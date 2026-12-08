# Install all required CRAN packages for r_analysis/
required_pkgs <- c(
  "tidyverse",
  "car",
  "glmnet",
  "pls",
  "boot",
  "corrplot",
  "broom",
  "knitr",
  "kableExtra",
  "patchwork",
  "rmarkdown",
  "pandoc"
)

missing_pkgs <- required_pkgs[!required_pkgs %in% rownames(installed.packages())]
if (length(missing_pkgs) > 0) {
  message("Installing missing packages: ", paste(missing_pkgs, collapse = ", "))
  install.packages(missing_pkgs, repos = "https://cloud.r-project.org")
} else {
  message("All required R packages are already installed.")
}
