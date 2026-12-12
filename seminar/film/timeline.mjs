export const fps = 60;

const clips = [
  ['01_multicollinearity_geometry_threejs', 'The geometry of collinearity', 32, 22, [
    [0, 'predictions', 'Nearly the same prediction', 'Two sets of weights can give almost the same prediction.'],
    [4, 'vectors', 'The predictors align', 'When two standardized predictor vectors nearly align, their correlation is high.'],
    [10, 'valley', 'The loss valley flattens', 'Moving along the bottom of the valley changes the residual sum of squares very little.'],
    [18, 'sign', 'A coefficient crosses zero', 'A small change in the fitted solution can move the second coefficient below zero.'],
    [27, 'vif', 'Uncertainty grows', 'In this two-predictor example, the variance inflation factor exceeds seven.'],
  ]],
  ['02_grpo_reward_hacking_threejs', 'The fit stays. The winner flips.', 36, 21, [
    [0, 'responses', 'Which answer would you reinforce?', 'A leads on rubric two. B leads on rubric one. Pick an answer.'],
    [5, 'trainingTie', 'Both rules learn the same line', 'On training rows where the rubrics agree, both weight rules predict twice the score.'],
    [12, 'weight', 'Watch the reward cross over', 'Start with equal weights. Move weight to rubric one. The two weights still add to two.'],
    [21, 'rank', 'The same prompt. A new winner.', 'A drops from seven to five. B rises from six to ten.'],
    [26, 'advantage', 'What the policy sees', 'G R P O sets the baseline within the group. A falls below average. B becomes the strongest signal.'],
    [33, 'paperFigure', 'DeepSeekMath · Figure 4', 'The original diagram calls this group computation.'],
  ]],
  ['03_halo_vs_human_threejs', 'The judge halo effect', 44, 31, [
    [0, 'field', 'The infrastructure behind a score', 'Cloud compute starts with people and hardware.'],
    [4, 'module', 'The run used an A100', 'The project notebook records an eighty gigabyte A one hundred in Colab.'],
    [9, 'runProof', 'A run you can trace', 'The nine billion scores came from a checkpoint. The twenty-seven billion judge processed all two thousand responses.'],
    [15, 'labels', 'Four matched pairs', 'We compare four human attributes with the closest Clef rubrics on the same responses.'],
    [21, 'halo', 'Scores may move together', 'A general impression could lift several rubric scores at once.'],
    [28, 'matched', 'Higher VIF in the matched set', 'Among four matched predictors, the maximum V I F is about five and a half times as large for Clef.'],
    [37, 'audit', 'Three coefficients have the opposite sign', 'In the full model, three rubric weights point opposite to their marginal correlations.'],
  ]],
  ['04_regularization_geometry_pcr_threejs', 'Stabilizing rubric weights', 50, 41, [
    [0, 'ridge', 'Ridge shrinks weights', 'Ridge penalizes squared weights. The solution moves closer to zero.'],
    [8, 'sparse', 'Lasso can set a weight to zero', 'Lasso can hit an axis and set a weight to zero. Elastic Net combines both penalties.'],
    [16, 'pca', 'PCR uses orthogonal axes', 'Principal component regression first expresses the predictors along orthogonal axes.'],
    [26, 'back', 'Return to rubric weights', 'Choose the number of components by cross-validation, then map the fitted weights back to rubric space.'],
    [34, 'intervals', 'Resample rows, check signs', 'Resample complete rows with their outcomes. This is the resulting coefficient plot from R.'],
    [44, 'stability', 'Count opposite signs', 'Lasso reduces the opposite-sign rate in this audit. Test-set performance remains a separate measure.'],
  ]],
  ['05_scaling_paradox_9b_27b_threejs', 'Scaling the judge', 34, 11, [
    [0, 'runProof', 'The same data, two judges', 'The Colab log shows both sets of scores and the verified export.'],
    [6, 'scale', 'Narrower intervals, similar conditioning', 'The condition number stays close. The O L S bootstrap intervals get narrower.'],
    [14, 'spread', 'Scores spread out', 'More spread in a predictor means a larger denominator in the coefficient variance formula.'],
    [23, 'variance', 'Three terms govern variance', 'Residual variance falls and mean predictor spread increases. Collinearity persists.'],
    [29, 'questions', 'Check weights before use', 'Before using these weights for reward scoring, check how stable they are.'],
  ]],
  ['teaser_reward_ranking_9x16', 'When AI judges agree too much', 60, 0, [
    [0, 'responses', 'Who gets the reward?', 'A and B receive similar rewards when both rubric weights are equal.'],
    [4, 'teaserRubrics', 'Rubrics move together', 'When correctness and clarity scores tend to rise together, it becomes harder to estimate each weight separately.'],
    [10, 'valley', 'A shallow loss valley', 'Several sets of weights produce nearly the same predictions.'],
    [19, 'weight', 'One weight changes sign', 'Equal weights put A first. Now change the weights while keeping their sum fixed.'],
    [27, 'rank', 'B moves ahead of A', 'B moves ahead of A. In G R P O, the policy can then get a different reward signal for the same group.'],
    [39, 'runProof', 'The run produced real scores', 'Two thousand responses, two Clef judges, and a verified CSV export.'],
    [45, 'teaserEvidence', 'What the data show', 'Clef has a higher matched maximum V I F. The larger judge has narrower O L S intervals.'],
    [51, 'questions', 'Do the signs hold?', 'Before using rubric weights for reward scoring, resample the data and check how often their signs change.'],
  ]],
];

export const videos = clips.map(([id, title, duration, poster, entries], index) => ({
  id, title, duration, poster, vertical: index === 5,
  shots: entries.map(([start, scene, heading, voice], i) => ({
    start, end: entries[i + 1]?.[0] ?? duration, scene, heading, voice,
  })),
}));
