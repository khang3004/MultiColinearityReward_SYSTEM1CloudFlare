export const fps = 60;

// Each beat carries an English caption and a separate Vietnamese performance line.
const clips = [
  ['01_multicollinearity_geometry_threejs', 'Why the weights disagree', 32, 14, [
    [0, 'predictions', 'Two fits. One prediction.', 'The weights disagree. The prediction barely moves.', 'Hai bộ hệ số khác nhau, mà dự đoán gần như y chang.'],
    [4, 'vectors', 'Two directions become one', 'As the angle closes, correlation rises.', 'Hai biến gần như trùng hướng. Biết biến này, mình đoán được phần lớn biến kia.'],
    [10, 'valley', 'The valley gets flatter', 'Follow the bead. The coefficients change much more than the fitting error.', 'Nhìn viên bi nè. Hệ số thay đổi nhiều khi mình đi dọc đáy thung lũng, còn sai số khớp gần như đứng yên.'],
    [18, 'sign', 'A weight crosses zero', 'A small change in fit can reverse the sign of a weight.', 'Chỉ cần kết quả khớp thay đổi một chút, hệ số thứ hai đã có thể đổi dấu.'],
    [27, 'vif', 'A wider range of estimates', 'Here, collinearity multiplies coefficient variance by more than seven.', 'Trong ví dụ này, phương sai của hệ số tăng hơn bảy lần.'],
  ]],
  ['02_grpo_reward_hacking_threejs', 'Same fit. New winner.', 36, 20, [
    [0, 'caseOpen', 'Which answer gets reinforced?', 'Two answers lead on different criteria. Which one would you reward?', 'A hơn ở một tiêu chí. B hơn ở tiêu chí còn lại. Bạn chọn bên nào?'],
    [5, 'trainingTie', 'The training rows hide the choice', 'When both rubric scores equal x, either rule gives 2x.', 'Trong những dòng mà hai điểm bằng nhau, hai cách đặt trọng số đều cho đúng hai lần số điểm đó.'],
    [12, 'weight', 'Change one weight', 'Move weight toward rubric 1 while keeping the sum fixed. The two rewards cross.', 'Mình tăng trọng số thứ nhất, giảm trọng số thứ hai để tổng vẫn bằng hai. Hai đường điểm thưởng cắt nhau.'],
    [21, 'rank', 'B takes the lead', 'A goes from 7 to 5. B goes from 6 to 10.', 'A từ bảy xuống năm. B từ sáu lên mười, rồi đứng đầu.'],
    [26, 'advantage', 'The learning signal changes', 'With the group as baseline, B now has the strongest positive advantage.', 'Khi lấy cả nhóm làm mốc, B có lợi thế dương lớn nhất. Tín hiệu đưa vào bước học đã đổi.'],
    [33, 'paperFigure', 'How GRPO compares answers', 'DeepSeekMath describes this as group computation.', 'Sơ đồ gốc của Deep Seek giải thích bước này.'],
  ]],
  ['03_halo_vs_human_threejs', 'Why judge scores move together', 44, 32, [
    [0, 'field', 'Two thousand answers to score', 'The audit starts with a real scoring run.', 'Tụi mình bắt đầu với hai ngàn câu trả lời.'],
    [4, 'module', 'The hardware behind the run', 'The project notebook records an A100 with 80 GB of memory.', 'Nhật ký Colab ghi nhận một card A một trăm, tám mươi ghi ga bai.'],
    [9, 'runProof', 'Follow the notebook log', 'The 9B scores came from a checkpoint. The 27B judge scored 2,000 responses.', 'Điểm của bản chín tỷ được lấy từ bản lưu. Bản hai mươi bảy tỷ chấm đủ hai ngàn câu.'],
    [15, 'labels', 'Match four human and model ratings', 'Compare the closest attributes on the same responses.', 'Trên cùng những câu trả lời đó, mình ghép bốn tiêu chí của người với bốn tiêu chí gần nhất của mô hình.'],
    [21, 'halo', 'One impression can move four scores', 'An overall impression might lift several rubric scores together.', 'Một câu trả lời nghe trôi chảy có thể tạo thiện cảm, rồi kéo nhiều điểm thành phần lên cùng lúc.'],
    [28, 'matched', 'The judge scores overlap more', 'The highest VIF in the matched set is about 5.5 times higher for Clef.', 'Trong bốn tiêu chí được ghép, hệ số phóng đại phương sai cao nhất của mô hình lớn gấp khoảng năm lần rưỡi.'],
    [37, 'audit', 'Three signs flip', 'Three full-model weights oppose their marginal correlations.', 'Khi đưa các tiêu chí vào cùng một mô hình, ba trọng số mang dấu ngược với tương quan riêng lẻ của chúng.'],
  ]],
  ['04_regularization_geometry_pcr_threejs', 'How to stabilize the weights', 50, 39, [
    [0, 'ridge', 'Ridge pulls weights toward zero', 'A squared penalty discourages large coefficients.', 'Rít thêm hình phạt theo bình phương hệ số. Hệ số càng lớn thì bị phạt càng nặng, nên nghiệm được kéo về gần không.'],
    [8, 'sparse', 'Lasso can land on zero', 'Lasso can set a weight to zero. Elastic Net blends the two penalties.', 'La sô có thể đưa hẳn một hệ số về không. Còn phương pháp kết hợp dùng cả hai kiểu phạt.'],
    [16, 'pca', 'PCR changes the view', 'Describe the predictors along orthogonal directions, then retain a subset.', 'Nhìn đám điểm theo chiều dài của nó. Hồi quy thành phần chính đổi sang các hướng vuông góc, rồi chỉ giữ lại một số hướng.'],
    [26, 'back', 'Go back to the original rubric scale', 'Select components by cross-validation, then map the weights back.', 'Mình chọn số hướng bằng kiểm định chéo, rồi quy đổi hệ số về từng tiêu chí ban đầu để còn giải thích được.'],
    [34, 'intervals', 'Refit after resampling rows', 'Resample whole rows and inspect the bootstrap intervals.', 'Lấy mẫu lại từng dòng nguyên vẹn, rồi khớp lại mô hình. Đây là các khoảng ước lượng thu được từ R.'],
    [44, 'stability', 'Count the opposite signs', 'Lasso lowers the opposite-sign rate. Held-out fit is a separate measure.', 'La sô giảm tỷ lệ ngược dấu trong lần kiểm tra này. Độ khớp trên tập giữ lại là chuyện riêng.'],
  ]],
  ['05_scaling_paradox_9b_27b_threejs', 'Does a larger judge help?', 34, 13, [
    [0, 'judges', 'Same answers. Two judges.', 'Does the larger judge separate the rubrics better?', 'Cùng câu trả lời, hai giám khảo. Bản lớn hơn có giúp gì?'],
    [4, 'runProof', 'Both judges feed the same export', 'The notebook traces both sets of scores.', 'Nhật ký ghi lại điểm của cả hai bản trong cùng một bảng.'],
    [9, 'scale', 'Narrower intervals, similar conditioning', 'The bootstrap intervals narrow. The condition number barely changes.', 'Khoảng ước lượng hẹp hơn, nhưng số điều kiện của bài toán gần như giữ nguyên.'],
    [16, 'spread', 'The scores spread out', 'Predictor spread increases the denominator of coefficient variance.', 'Điểm phân tán rộng hơn, nên mẫu số trong công thức phương sai của hệ số cũng lớn hơn.'],
    [23, 'variance', 'Inspect all three terms', 'Residual variance falls and predictor spread rises. Collinearity persists.', 'Phương sai phần dư giảm. Độ phân tán của biến tăng. Còn sự chồng lấp giữa các biến thì vẫn ở đó.'],
    [29, 'questions', 'Audit before using the weights', 'Test weight stability before putting the rewards to work.', 'Trước khi dùng làm điểm thưởng, mình thử xem các trọng số có đứng vững không.'],
  ]],
  ['teaser_reward_ranking_9x16', 'When AI judges agree too much', 60, 2, [
    [0, 'caseOpen', 'Which answer wins?', 'With equal weights, A scores 7 and B scores 6.', 'Chấm đều hai tiêu chí, A được bảy, B được sáu.'],
    [4, 'teaserRubrics', 'Rubrics move together', 'When two scores rise together, their separate weights are harder to estimate.', 'Khi hai tiêu chí hay tăng cùng nhau, mình khó tách riêng đóng góp của từng cái.'],
    [10, 'valley', 'A shallow loss valley', 'Different sets of weights can have very similar training fit.', 'Nhìn viên bi đi dọc đáy. Trọng số thay đổi nhiều, mà độ khớp trên dữ liệu huấn luyện gần như vậy.'],
    [19, 'weight', 'Keep the weight sum fixed', 'Shift weight toward rubric 1. A and B cross.', 'Bây giờ tăng trọng số tiêu chí thứ nhất, nhưng giữ nguyên tổng. Hai đường điểm thưởng cắt nhau.'],
    [27, 'rank', 'B moves ahead of A', 'The same answers now send a different signal to the learning update.', 'B vượt A. Câu trả lời vẫn như cũ, nhưng tín hiệu cho bước cập nhật đã khác. Đó mới là điều mình cần kiểm tra.'],
    [39, 'runProof', 'Real scores, recorded in Colab', 'Two thousand responses, two Clef judges and one verified export.', 'Tụi mình dùng hai ngàn câu trả lời, hai bản giám khảo, rồi kiểm tra bảng điểm xuất ra.'],
    [45, 'teaserEvidence', 'Intervals narrow; overlap remains', 'The larger judge gives narrower OLS intervals while conditioning stays similar.', 'Bản lớn cho khoảng ước lượng hẹp hơn, nhưng độ chồng lấp giữa các tiêu chí vẫn tương tự.'],
    [51, 'questions', 'Would the signs hold up?', 'Resample the rows and see whether the same weights keep their signs.', 'Nếu lấy mẫu lại những dòng này, hệ số còn giữ dấu như cũ không? Hãy thử trước khi dùng chúng để chấm điểm thưởng.'],
  ]],
];

export const videos = clips.map(([id, title, duration, poster, entries], index) => ({
  id, title, duration, poster, vertical: index === 5,
  shots: entries.map(([start, scene, heading, caption, voice], i) => ({
    start, end: entries[i + 1]?.[0] ?? duration, scene, heading, caption, voice,
  })),
}));
