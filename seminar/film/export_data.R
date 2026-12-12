# Export aggregate research results for the seminar deck, web player, and Three.js renderer.
# Resolves paths relative to this script so it works from repo root or seminar/.
script_arg <- grep("^--file=", commandArgs(trailingOnly = FALSE), value = TRUE)
script_dir <- if (length(script_arg) > 0L) {
  normalizePath(dirname(sub("^--file=", "", script_arg[1L])), mustWork = TRUE)
} else {
  normalizePath("seminar/film", mustWork = TRUE)
}
seminar_dir <- normalizePath(file.path(script_dir, ".."), mustWork = TRUE)
repo_root <- normalizePath(file.path(seminar_dir, ".."), mustWork = TRUE)
old_wd <- setwd(repo_root)
on.exit(setwd(old_wd), add = TRUE)

source("r_analysis/04_scaling_halo_effect.R")
# Keep incidental diagnostic graphics from opening Rplots.pdf.
grDevices::pdf(NULL)

output <- script_dir
web_dir <- file.path(seminar_dir, "web")
dat <- load_and_split_data("data/real_clef_reward.csv")
assert_real_data(dat)
stopifnot(dat$has_clef27b,
          !any(grepl("^human_", c(colnames(dat$X_train), colnames(dat$X_test)))))

diag <- run_diagnostics(dat)
fits <- run_models_and_pcr(dat)
boot <- run_beta_stability_bootstrap(dat, fits, R_boot = 1000, seed = 42)
scaling <- run_scaling_halo_effect(dat, R_boot = 1000)
stopifnot(scaling$available)

rubric_cor <- cor(dat$train_df[dat$rubric_vars])
largest <- which(upper.tri(rubric_cor) & abs(rubric_cor) == max(abs(rubric_cor[upper.tri(rubric_cor)])),
                 arr.ind = TRUE)[1L, ]
scales <- list(dat$rubric_vars, dat$clef27b_vars)
score_histogram <- function(vars) {
  # Cut points shared across judges. Return the mean proportion across rubrics.
  breaks <- seq(0, 4, 0.25)
  vapply(dat$train_df[vars], function(values) {
    hist(values, breaks, plot = FALSE, include.lowest = TRUE)$counts / length(values)
  }, numeric(length(breaks) - 1L)) |> rowMeans()
}
sxx_mean <- vapply(scales, function(vars) {
  (nrow(dat$train_df) - 1) * mean(vapply(dat$train_df[vars], var, numeric(1)))
}, numeric(1))
sigma2 <- vapply(scales, function(vars) {
  other <- rebind_design(dat, vars)
  sigma(lm(other$form_full, data = other$train_df))^2
}, numeric(1))

payload <- list(
  source = "data/real_clef_reward.csv",
  seed = 42L, train = nrow(dat$train_df), test = nrow(dat$test_df), resamples = boot$R_boot,
  correlation = list(value = rubric_cor[largest[1], largest[2]],
                     pair = rownames(rubric_cor)[largest]),
  matched = diag$halo_comparison_tbl,
  matrix = diag$cross_cor_mat,
  sign_audit = diag$paradox_table,
  models = fits$model_comparison,
  pcs = fits$opt_ncomp,
  pc_loadings = fits$pc_loadings_tbl,
  boot = boot$summary_by_model,
  intervals = boot$boot_long,
  scaling = scaling$scaling_tbl,
  histogram = lapply(scales, score_histogram),
  sxx_ratio = sxx_mean[2] / sxx_mean[1],
  sigma2 = sigma2
)
jsonlite::write_json(payload, file.path(output, "results.json"), digits = 12,
                     auto_unbox = TRUE, pretty = TRUE)

vif <- diag$halo_comparison_tbl$Max_VIF
s <- scaling$scaling_tbl
bs <- boot$summary_by_model
inter <- diag$gvif_inter_raw$GVIF_adj[grepl(":", diag$gvif_inter_raw$Term)]
centered <- diag$gvif_inter_centered$GVIF_adj[grepl(":", diag$gvif_inter_centered$Term)]
helpfulness <- table(factor(c(dat$y_train, dat$y_test), levels = 0:4))
domain <- diag$partial_f_domain
domain_loss_ratio <- domain$RSS[2] / domain$RSS[1]
domain_p <- strsplit(sprintf("%.2e", domain[["Pr(>F)"]][2]), "e", fixed = TRUE)[[1]]
clarity <- subset(diag$paradox_table, term == "X5_clarity")
clarity_interval <- subset(boot$boot_long, Model == "OLS" & Predictor == "X5_clarity")
stopifnot(nrow(clarity) == 1L, nrow(clarity_interval) == 1L)
commands <- c(
  SampleSize = format(nrow(dat$train_df) + nrow(dat$test_df), big.mark = ","),
  TrainSize = format(nrow(dat$train_df), big.mark = ","),
  TestSize = as.character(nrow(dat$test_df)),
  MatchHumanVif = sprintf("%.2f", vif[1]), MatchJudgeVif = sprintf("%.2f", vif[2]),
  VifRatio = sprintf("%.1f", vif[2] / vif[1]),
  RawInteraction = sprintf("%.2f", inter), CenteredInteraction = sprintf("%.2f", centered),
  DomainF = sprintf("%.2f", domain$F[2]),
  DomainDf = as.character(domain$Df[2]),
  DomainResidDf = as.character(domain$Res.Df[2]),
  DomainPMantissa = domain_p[1], DomainPExponent = as.character(as.integer(domain_p[2])),
  DomainResidual = sprintf("%.2f", 100 * domain_loss_ratio),
  DomainGain = sprintf("%.2f", 100 * (1 - domain_loss_ratio)),
  ClarityR = sprintf("%+.3f", clarity$Marginal_r_with_Y),
  ClarityBeta = sprintf("%+.3f", clarity$estimate),
  ClarityLow = sprintf("%+.3f", clarity_interval$CI_Low),
  ClarityHigh = sprintf("%+.3f", clarity_interval$CI_High),
  LengthF = sprintf("%.2f", diag$partial_f_length$F[2]),
  OlsFlip = sprintf("%.1f", bs$Mean_Sign_Flip_Pct[1]),
  RidgeFlip = sprintf("%.1f", bs$Mean_Sign_Flip_Pct[2]),
  OlsFlipExact = sprintf("%.2f", bs$Mean_Sign_Flip_Pct[1]),
  RidgeFlipExact = sprintf("%.2f", bs$Mean_Sign_Flip_Pct[2]),
  LassoFlip = sprintf("%.2f", bs$Mean_Sign_Flip_Pct[3]),
  SmallKappa = sprintf("%.2f", s$Condition_Number[1]),
  LargeKappa = sprintf("%.2f", s$Condition_Number[2]),
  SmallCI = sprintf("%.3f", s$OLS_Mean_CI_Width[1]),
  LargeCI = sprintf("%.3f", s$OLS_Mean_CI_Width[2]),
  IntervalDrop = as.character(round(100 * (1 - s$OLS_Mean_CI_Width[2] / s$OLS_Mean_CI_Width[1]))),
  SmallRidge = sprintf("%.3f", s$Ridge_Test_R2[1]),
  LargeRidge = sprintf("%.3f", s$Ridge_Test_R2[2]),
  SpreadRatio = sprintf("%.2f", payload$sxx_ratio),
  StrongAngle = sprintf("%.2f", acos(payload$correlation$value) * 180 / pi),
  Gap = sprintf("%+.3f", s$Diag_Validity_Gap[1]),
  Components = as.character(fits$opt_ncomp),
  HelpZero = as.character(helpfulness[1]), HelpOne = as.character(helpfulness[2]),
  HelpTwo = as.character(helpfulness[3]), HelpThree = as.character(helpfulness[4]),
  HelpFour = as.character(helpfulness[5])
)
writeLines(sprintf("\\newcommand{\\%s}{%s}", names(commands), commands),
           file.path(output, "results.tex"))

# Emit web/slide-data.js directly from the same verified command map (no regex scraping).
slide_data_json <- jsonlite::toJSON(as.list(commands), auto_unbox = TRUE, pretty = TRUE)
writeLines(
  c(
    "// Generated directly by film/export_data.R from verified R aggregates.",
    sprintf("window.seminarData = %s;", slide_data_json)
  ),
  file.path(web_dir, "slide-data.js")
)

# Projection-sized vector charts for the two evidence slides.
chart_dir <- file.path(seminar_dir, "assets", "charts")
dir.create(chart_dir, recursive = TRUE, showWarnings = FALSE)
paper <- "#FAFAF8"
ink <- "#16222A"
teal <- "#086779"
warm <- "#92510C"
theme_projection <- theme_minimal(base_size = 14) +
  theme(text = element_text(colour = ink),
        axis.text = element_text(colour = ink),
        plot.background = element_rect(fill = paper, colour = NA),
        plot.margin = margin(9, 12, 7, 8),
        legend.position = "top",
        legend.title = element_blank())

cross <- as.data.frame(as.table(diag$cross_cor_mat))
names(cross) <- c("Human", "Clef", "r")
human_labels <- setNames(c("Correctness", "Coherence", "Complexity", "Verbosity"), dat$human_vars)
clef_labels <- setNames(c("Correctness", "Coherence", "Depth", "Conciseness"), dat$matched_4_rubrics)
cross$Matched <- as.integer(cross$Human) == as.integer(cross$Clef)
heat <- ggplot(cross, aes(Clef, Human)) +
  geom_tile(aes(fill = r), width = .98, height = .97, colour = paper, linewidth = .6) +
  geom_tile(data = subset(cross, Matched), width = .98, height = .97,
            fill = NA, colour = ink, linewidth = 1) +
  geom_text(aes(label = sprintf("%+.3f", r)), colour = ink, size = 4.4) +
  scale_x_discrete(labels = clef_labels, expand = expansion(add = .51)) +
  scale_y_discrete(labels = human_labels, limits = rev(dat$human_vars), expand = expansion(add = .51)) +
  scale_fill_gradient2(low = "#edc78f", mid = "#f4f1e9", high = "#7cbdc8",
                       midpoint = 0, limits = c(-.6, .6), breaks = c(-.5, 0, .5)) +
  labs(x = "Clef-9B rubric", y = "Human attribute") +
  theme_projection + theme(panel.grid = element_blank(),
                           legend.position = "bottom",
                           axis.text.x = element_text(size = 11))
ggsave(file.path(chart_dir, "seminar_cross_method.pdf"), heat,
       width = 7.4, height = 4.4, device = grDevices::pdf)
ggsave(file.path(chart_dir, "seminar_cross_method.png"), heat,
       width = 7.4, height = 4.4, dpi = 145)

rubric_labels <- setNames(
  c("Correctness", "Relevance", "Coherence", "Depth", "Clarity", "Instruction following",
    "Completeness", "Conciseness", "Formatting", "Tone"),
  dat$rubric_vars
)
forest <- ggplot(boot$boot_long, aes(Boot_Mean, Predictor, xmin = CI_Low, xmax = CI_High,
                                    colour = Model, shape = Model, group = Model)) +
  geom_vline(xintercept = 0, colour = ink, linewidth = .5, linetype = 2) +
  geom_errorbar(orientation = "y", width = .12, linewidth = .75,
                position = position_dodge(width = .58, orientation = "y")) +
  geom_point(size = 2.2, position = position_dodge(width = .58, orientation = "y")) +
  scale_y_discrete(labels = rubric_labels, limits = rev(dat$rubric_vars)) +
  scale_colour_manual(values = c(OLS = "#606e76", Ridge = teal, Lasso = warm)) +
  scale_shape_manual(values = c(OLS = 16, Ridge = 17, Lasso = 15)) +
  labs(x = "Coefficient estimate and 95% percentile interval", y = NULL) +
  theme_projection + theme(panel.grid.minor = element_blank(), axis.text.y = element_text(size = 11))
ggsave(file.path(chart_dir, "seminar_bootstrap.pdf"), forest,
       width = 7.4, height = 4.8, device = grDevices::pdf)
ggsave(file.path(chart_dir, "seminar_bootstrap.png"), forest,
       width = 7.4, height = 4.8, dpi = 145)

interval_widths <- data.frame(
  Judge = factor(c("Clef 9B", "Clef 27B"), levels = c("Clef 9B", "Clef 27B")),
  Width = s$OLS_Mean_CI_Width
)
widths <- ggplot(interval_widths, aes(Judge, Width, fill = Judge)) +
  geom_col(width = .46) +
  geom_text(aes(label = sprintf("%.3f", Width)), vjust = -.55, colour = ink, size = 6) +
  scale_fill_manual(values = c("Clef 9B" = "#68777f", "Clef 27B" = teal), guide = "none") +
  scale_y_continuous(limits = c(0, max(interval_widths$Width) * 1.2),
                     expand = expansion(mult = c(0, 0))) +
  labs(x = NULL, y = "Mean OLS 95% interval width") +
  theme_projection + theme(panel.grid.minor = element_blank(), panel.grid.major.x = element_blank())
ggsave(file.path(chart_dir, "seminar_scaling_width.png"), widths,
       width = 7.4, height = 4.4, dpi = 160)

invisible(grDevices::dev.off())
