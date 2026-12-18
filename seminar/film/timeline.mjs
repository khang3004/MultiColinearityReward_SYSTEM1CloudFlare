export const fps = 60;

// Each beat carries an English caption and a separate Vietnamese performance line.
const clips = [
  ['01_multicollinearity_geometry_threejs', 'Why the weights disagree', 32, 14, [
    [0, 'predictions', 'Two fits. One prediction.', 'Collinear rubrics or dummy traps (1 = ΣDⱼ) leave predictions fixed while weights drift.', 'Hệ số khác nhau. Dự đoán gần như giống hệt.'],
    [4, 'vectors', 'Two directions become one', 'As the angle closes, r = cos θ rises and unique predictor signal shrinks.', 'Hai biến gần như cùng hướng. Biết biến này, mình đoán được phần lớn biến kia.'],
    [10, 'valley', 'The valley gets flatter', 'Follow the bead: coefficients slide far along the valley floor while RSS barely moves.', 'Nhìn viên bi đi dọc theo đáy. Hệ số thay đổi rõ rệt, còn sai số gần như giữ nguyên.'],
    [18, 'sign', 'A weight crosses zero', 'Small sample noise pushes a positive rubric across zero into a sign flip.', 'Chỉ một thay đổi nhỏ cũng có thể đẩy hệ số thứ hai qua số không.'],
    [27, 'vif', 'Var(β̂ⱼ) = σ² · VIFⱼ / Sₓₓ,ⱼ', 'Collinearity multiplies coefficient variance by VIF > 7 on matched Clef rubrics.', 'Trong ví dụ này, phương sai của hệ số lớn hơn bảy lần.'],
  ]],
  ['02_grpo_reward_hacking_threejs', 'Same fit. New winner.', 36, 20, [
    [0, 'caseOpen', 'Which answer gets reinforced?', 'Two answers lead on different criteria. Which one would you reward?', 'Hai câu mạnh ở hai mặt khác nhau. Bạn chọn câu nào?'],
    [5, 'trainingTie', 'The training rows hide the choice', 'When both rubric scores equal x, either rule gives 2x.', 'Ở những dòng mà hai tiêu chí cho cùng một điểm, cả hai bộ trọng số đều nhân đôi điểm đó.'],
    [12, 'weight', 'Change one weight', 'Move weight toward rubric 1 while keeping the sum fixed. The two rewards cross.', 'Tăng trọng số thứ nhất và giảm trọng số thứ hai, sao cho tổng vẫn bằng hai. Hai đường điểm thưởng cắt nhau.'],
    [21, 'rank', 'B takes the lead', 'A goes from 7 to 5. B goes from 6 to 10.', 'Câu đầu từ bảy xuống năm. Câu sau từ sáu lên mười.'],
    [26, 'advantage', 'The learning signal changes', 'With the group as baseline, B now has the strongest positive advantage.', 'Lấy điểm trung bình của nhóm làm mốc. Giờ câu thứ hai có lợi thế dương lớn nhất.'],
    [33, 'paperFigure', 'How GRPO compares answers', 'DeepSeekMath describes this as group computation.', 'Đây là sơ đồ gốc trong bài báo.'],
  ]],
  ['03_halo_vs_human_threejs', 'Why judge scores move together', 44, 32, [
    [0, 'field', 'Two thousand answers to score', 'The audit starts with a real scoring run.', 'Tụi mình bắt đầu với hai ngàn câu trả lời.'],
    [4, 'module', 'The hardware behind the run', 'The project notebook records an A100 with 80 GB of memory.', 'Đây là phần cứng dùng để chấm điểm. Thông số có trong nhật ký.'],
    [9, 'runProof', 'Follow the notebook log', 'The 9B scores came from a checkpoint. The 27B judge scored 2,000 responses.', 'Mô hình nhỏ dùng lại điểm đã lưu. Mô hình lớn chấm đủ hai ngàn câu.'],
    [15, 'labels', 'Match four human and model ratings', 'Compare the closest attributes on the same responses.', 'Trên cùng câu trả lời, mình đối chiếu bốn tiêu chí của người chấm và mô hình.'],
    [21, 'halo', 'One impression can move four scores', 'An overall impression might lift several rubric scores together.', 'Một câu trả lời nghe trôi chảy có thể tạo thiện cảm, rồi kéo nhiều điểm thành phần lên cùng lúc.'],
    [28, 'matched', 'The judge scores overlap more', 'The highest VIF in the matched set is about 5.5 times higher for Clef.', 'Khi so bốn tiêu chí tương ứng, chỉ số cao nhất của mô hình gấp khoảng năm lần rưỡi phía người chấm.'],
    [37, 'audit', 'Three signs flip', 'Three full-model weights oppose their marginal correlations.', 'Khi xét các tiêu chí cùng lúc, ba hệ số có dấu ngược với tương quan của từng tiêu chí với độ hữu ích.'],
  ]],
  ['04_regularization_geometry_pcr_threejs', 'How to stabilize the weights', 50, 39, [
    [0, 'ridge', 'Ridge shrinks variance (−41.3% CI)', 'L₂ penalty narrows intervals, yet Clarity (90.8%) and Depth (82.2%) still flip.', 'Cách đầu tiên phạt theo bình phương hệ số. Mức phạt tăng nhanh, kéo hệ số về gần số không.'],
    [8, 'sparse', 'Lasso prunes 5/10 rubrics to zero', 'L₁ sets redundant rubrics to exact zero. Elastic Net (α = 0.5) groups correlated ones.', 'Phạt theo độ lớn của hệ số có thể đưa hệ số về đúng số không. Cách thứ ba kết hợp hai kiểu phạt.'],
    [16, 'pca', 'PCR is unsupervised (blind to Y)', 'PCA maximizes Var(X) without seeing Y, so 10-fold CV must retain 13 of 15 PCs.', 'Hồi quy thành phần chính xoay sang các hướng vuông góc với nhau, rồi chỉ dùng một số hướng để dự đoán.'],
    [26, 'back', 'Back-project to rubric scale', 'Map retained PC weights back via γ̂ = Aα̂ to inspect individual rubric signs.', 'Mình thử trên nhiều phần dữ liệu để chọn số hướng, rồi quy hệ số về từng tiêu chí ban đầu.'],
    [34, 'intervals', 'Pairs Bootstrap (R = 1,000)', 'Discrete Y ∈ {0..4} forms 5 residual bands, motivating distribution-free Pairs Bootstrap.', 'Mình lấy mẫu từng dòng. Một dòng có thể xuất hiện nhiều lần. Sau mỗi lượt, mình ước lượng lại các hệ số.'],
    [44, 'stability', 'Lasso (4.62%) or Non-Negative Ridge', 'Use Lasso to prune rubrics, or Non-Negative Ridge (lower.limits = 0) to keep all 10 safely.', 'Cách này giảm tỷ lệ ngược dấu. Sai số dự đoán được đo trên tập giữ lại.'],
  ]],
  ['05_scaling_paradox_9b_27b_threejs', 'Does a larger judge help?', 34, 13, [
    [0, 'judges', 'Same 2,000 answers. Two judges.', 'Does scaling 3× from Clef-9B to Clef-27B cure the Halo Effect?', 'Hai giám khảo chấm cùng một bộ câu trả lời.'],
    [4, 'runProof', 'Verified A100-80GB paired run', 'Both judges scored identical HelpSteer2 rows in bfloat16 (0 NaNs).', 'Hai bộ điểm được lưu chung. Mình có thể đối chiếu trong nhật ký.'],
    [9, 'scale', '+34.4% Test R² · +41.4% Validity Gap', '27B lifts Ridge R² (0.213 → 0.286) and narrows OLS CIs (−31%), yet GVIF rises (4.01 → 4.13).', 'Khoảng ước lượng hẹp hơn. Số điều kiện của ma trận thay đổi rất ít.'],
    [16, 'spread', 'Why CIs narrow: 1.54× wider Sₓₓ', '27B scores spread 1.54× wider, increasing Sₓₓ in the denominator of Var(β̂ⱼ).', 'Điểm phân tán rộng hơn, nên mẫu số trong công thức phương sai của hệ số cũng lớn hơn.'],
    [23, 'variance', 'The Halo Paradox persists', 'Higher R² and wider Sₓₓ narrow CIs, but 3 of 10 rubrics still flip sign at 27B.', 'Phương sai phần dư giảm, còn độ phân tán của biến tăng. Các biến vẫn phụ thuộc nhau.'],
    [29, 'questions', 'Scale improves signal, not conditioning', 'Always pair larger judges with Lasso or Non-Negative Ridge before GRPO updates.', 'Hãy kiểm tra độ ổn định của trọng số trước khi tính điểm thưởng.'],
  ]],
  ['teaser_reward_ranking_9x16', 'When AI judges agree too much', 60, 2, [
    [0, 'caseOpen', 'Which answer wins?', 'With equal weights, A scores 7 and B scores 6.', 'Chấm đều hai tiêu chí. Câu đầu bảy, câu sau sáu.'],
    [4, 'teaserRubrics', 'Rubrics move together', 'When two scores rise together, their separate weights are harder to estimate.', 'Nếu hai loại điểm thường tăng cùng nhau, mình khó biết mỗi loại đóng góp bao nhiêu.'],
    [10, 'valley', 'A shallow loss valley', 'Different sets of weights can have very similar training fit.', 'Viên bi trượt dọc theo đáy. Trọng số thay đổi nhiều, còn sai số trên tập huấn luyện gần như giữ nguyên.'],
    [19, 'weight', 'Keep the weight sum fixed', 'Shift weight toward rubric 1. A and B cross.', 'Tăng trọng số của tiêu chí thứ nhất, nhưng giữ nguyên tổng. Nhìn hai đường điểm thưởng cắt nhau.'],
    [27, 'rank', 'B moves ahead of A', 'The same answers now send a different signal to the learning update.', 'Câu thứ hai vượt lên. Câu trả lời giữ nguyên, nhưng tín hiệu hướng dẫn mô hình học đã đổi.'],
    [39, 'runProof', 'Real scores, recorded in Colab', 'Two thousand responses, two Clef judges and one verified export.', 'Cả hai mô hình chấm cùng hai ngàn câu. Tụi mình kiểm tra số liệu trước khi phân tích.'],
    [45, 'teaserEvidence', 'Intervals narrow; overlap remains', 'The larger judge gives narrower OLS intervals while conditioning stays similar.', 'Mô hình lớn cho khoảng ước lượng hẹp hơn. Các điểm vẫn phụ thuộc nhau ở mức tương tự.'],
    [51, 'questions', 'Would the signs hold up?', 'Resample the rows and see whether the same weights keep their signs.', 'Nếu lấy mẫu lại theo từng dòng, hệ số còn giữ dấu như cũ không? Đó là điều mình cần kiểm tra trước khi dùng chúng để tính điểm thưởng.'],
  ]],
];

export const videos = clips.map(([id, title, duration, poster, entries], index) => ({
  id, title, duration, poster, vertical: index === 5,
  shots: entries.map(([start, scene, heading, caption, voice], i) => ({
    start, end: entries[i + 1]?.[0] ?? duration, scene, heading, caption, voice,
  })),
}));
