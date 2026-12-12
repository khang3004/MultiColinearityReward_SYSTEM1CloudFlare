# Khi giám khảo AI chấm các tiêu chí quá giống nhau


Bản trình chiếu hiện tại sử dụng một hình chủ đạo lớn và ba số liệu phụ ở phần tổng kết, lấy bố cục làm gợi ý từ [mẫu Figma iPhone 16 Pro](https://www.figma.com/design/YmlbsWCsiitE9PYi8HiH3w/All-Apple-Event-Summary-Slides-2019-2026--Community-?node-id=607-13). Ba tương tác giữ chỗ cho chủ thể qua từng bước: trục reward khi đổi trọng số, các hàng đáp án khi chuẩn hóa theo nhóm, và chung gốc tọa độ khi kéo góc giữa hai predictor. Trong clip xếp hạng, giữ nhãn A/B/C cố định qua điểm hòa để người xem theo được cả ba giá trị. Clip dọc và ngang xuất ở 60 fps.

> Cập nhật khi dựng: deck, chữ trên hình, phụ đề và lời dẫn thành phẩm đều dùng tiếng Anh. Lời thoại tiếng Việt trong đặc tả này là bản tham chiếu nội dung. Kịch bản tiếng Anh được sử dụng nằm ở [film/timeline.mjs](film/timeline.mjs).

Đặc tả sản xuất cho seminar Statistical Modeling. Dùng tài liệu này làm prompt đầu vào khi dựng năm clip ngang bằng Three.js, cắt một teaser dọc và phối hợp chúng với deck Beamer. Lời dẫn mẫu bằng tiếng Việt. Tiêu đề slide giữ tiếng Anh theo deck seminar hiện có.

**Luận điểm của phim.** Hai mô hình có thể dự đoán gần giống nhau trên tập đang xét dù đặt trọng số rất khác lên từng rubric. Nếu dùng các trọng số đó để chấm một nhóm câu trả lời mới, thứ tự reward có thể đổi. Seminar lần theo cơ chế từ hình học OLS đến kiểm tra thực nghiệm trên HelpSteer2.

## Bản dựng hiện tại · Apple Việt Nam và seminar 26 slide

Hai phim tham chiếu bổ sung hai cách trình bày. Bản dựng mượn nhịp bố cục, ánh sáng và cách đặt bằng chứng. Tất cả hình học, biểu đồ, chữ và giọng đọc của seminar được dựng từ mã và dữ liệu dự án.

### MacBook Pro M6 · 57,6 giây

Phân tích bản 640×360, 30 fps bằng rea-video. Vòng survey và review xác định 32 cảnh và 118 khung then chốt, gồm cảnh đồ họa chữ, cảnh sản phẩm có tính chất 3D, và cảnh có nội dung phần mềm trong khung. Cách tạo lớp hình bên trong màn hình, phần mềm dựng gốc và nguồn nhạc chi tiết cần tài liệu sản xuất để xác nhận. Các mốc dưới đây dựa trên khung hình đã xem. [Apple Việt Nam · MacBook Pro](https://www.youtube.com/watch?v=nVja6Ib1ezE)

| Mốc | Cảnh và dàn dựng | Chuyển sang seminar |
|---|---|---|
| 00:00–00:05,3 | Chữ nhỏ giữa nền đen. Cắt sang mép kim loại dài rồi vào cận cảnh. Một vệt cyan chạy trên cạnh. | Mở clip bằng một khối 3D trên nền gần đen. Ánh cạnh cho thấy hình dạng, rồi mới hiện tiêu đề và nhãn. |
| 00:05,3–00:12,8 | Góc hẹp chuyển thành hai vật thể đầy đủ. Ba ô chip xuất hiện cùng hệ phối cảnh và khác màu nhận diện. | Với 9B và 27B, giữ góc máy và mặt chuẩn chung. Đổi nét nhấn cyan/hổ phách, giữ tên model cạnh vật thể. |
| 00:12,8–00:24,2 | Một dòng dẫn trên nền đen, sau đó đặt ví dụ trong khung màn hình và cắt gần vào timeline chỉnh sửa. | Tách lời hứa và chứng minh. Đặt công thức trước trên slide, mở clip ở đúng cơ chế cần nhìn. |
| 00:24,2–00:33,5 | Chữ ngắn xen khung phần mềm, từ toàn bộ ứng dụng đến cửa sổ đang thao tác. | Khi đi từ HelpSteer2 tới bảng điểm Clef, giữ cùng đơn vị là một cặp prompt và response. |
| 00:33,5–00:42,7 | Biểu tượng pin và mốc thời lượng giữ riêng. Một đường sáng theo cạnh màn hình mở sang ví dụ có màu bão hòa. | Mỗi slide dữ liệu giữ một số chủ đạo. Giữ đủ thời gian đọc 5,5×, 4,62% hoặc 31% rồi mới qua phép so kế tiếp. |
| 00:42,7–00:57,6 | Cắt sang chi tiết cổng, nút và mép máy. Đóng bằng silhouette và khung chữ tĩnh. | Dành một nhịp cận cho hệ số đi qua 0, rồi trả về biểu đồ để đọc dấu và hệ quả. |

### iPhone Duo · storyboard nguồn 174 giây

Đối chiếu storyboard theo thời gian của cùng video, khoảng một mẫu mỗi hai giây, ở mức 320×180 cho từng ô. Bản tải MP4 của đường dẫn này trả về 403. Mốc cắt vì vậy là xấp xỉ. Phần mô tả YouTube ghi ba bài nhạc. Storyboard không đủ để gán từng bài hoặc hiệu ứng vào một mốc hình cụ thể. [Apple Việt Nam · iPhone Duo](https://www.youtube.com/watch?v=vljtGg_r7zc)

| Mốc xấp xỉ | Bằng chứng trên storyboard | Chuyển sang seminar |
|---|---|---|
| 00:00–00:14 | Một vật thể ở giữa nền sáng. Trạng thái đóng và mở giữ cùng trục khung rồi mở đến hai tay. | Giữ hai vector cùng gốc trước và sau đổi góc. Đừng đổi thang hoặc vị trí đồng thời với phép so. |
| 00:14–01:05 | Giao diện, video và hai ứng dụng thay nhau xuất hiện trong cùng diện tích. Khung ít chữ và chi tiết được đọc ngay trong thao tác. | Cho bảng thưởng và hai bộ trọng số đứng tại chỗ. Chỉ cập nhật thứ tự A, B, C và highlight dòng dẫn đầu. |
| 01:05–01:37 | Cạnh hẹp, ảnh tách lớp và cận bản lề. Hướng nhìn đi từ hình dáng đến cơ chế rồi trở lại trạng thái sử dụng. | Với OLS, chuyển từ hai cột sang mặt RSS và trở về mặt phẳng hệ số. Vẽ hình học trong clip, đọc công thức từ slide. |
| 01:37–02:21 | Vật thể làm neo khi chuyển qua chơi game, ngoài trời và cuộc gọi. Có các đoạn toàn cảnh và ảnh/ví dụ xen vào. | Xen giữa cảnh 3D trên đen và bằng chứng trên nền sáng. Chuyển vì câu hỏi thay đổi, giữ nguyên đơn vị và màu của loạt dữ liệu. |
| 02:21–02:54 | Quay về phông sáng, đổi hình dáng và khép lại bằng tên sản phẩm cùng chữ cuối khung. | Recap tập trung vào bốn việc cần kiểm tra. Kết trên một khung ổn định với liên kết bằng chứng. |

### Prompt dựng lại cho nội dung seminar

Tạo khung 1920×1080, 60 fps, tiêu đề bằng Avenir Next và chú thích ngắn. Cảnh 3D dùng nền #08090D, camera phối cảnh 39°, bề mặt graphite, ánh chính ấm và ánh cạnh cyan. Lấy một chủ thể mỗi cảnh. Mở bằng medium close-up, tăng nhẹ góc hoặc đổi góc để lộ đúng một chi tiết mang nghĩa. Giữ camera khi người xem cần đọc trục. Chuyển sang bằng chứng nền #F8F7F2, số chính màu #006557 và một màu ấm cho phép so. Đặt đồ thị lên khung chung, dùng thang cố định trong mỗi phép so và đặt nhãn cạnh dữ liệu. Tiêu đề vào trong 0,42 giây rồi dừng để đọc. Bỏ thanh tiến độ trang trí trong khung video. Giọng đọc và caption tiếng Anh giải thích hành động đang diễn ra.

Ở clip ranking, giữ A = (3, 4), B = (4, 2), C = (2, 2). Dùng chung ví dụ này cho slide 2–4 và recap. Trên video, mở bằng ba khối 3D, cắt sang hai biểu đồ điểm có cùng thang khi so hai bộ trọng số, rồi chuyển sang nhịp giải thích dấu. Trên slide, giữ nội dung đọc theo ba nhịp và để người nói quyết định lúc lộ kết quả. Trong các phần học thuật, slide 10–15 dẫn từ góc cột tới hạng, trị kỳ dị và VIF. Phần diễn giải dài và giả thiết toán học nằm trong presenter notes. [Kịch bản và mốc dựng](film/timeline.mjs) · [Sân khấu Three.js](film/world.mjs) · [Khung compositing](film/stage.mjs) · [Presenter notes](presenter_notes.md)

## 1. Ba video tham chiếu của đặc tả lần đầu

Mốc dưới đây tính từ đầu bản tải. Phân tích kịch bản dựa trên phụ đề, còn mô tả hình ảnh dựa trên khung hình đã xem. Mốc có dấu `≈` là ranh giới quan sát, có thể nằm giữa hai mẫu. Các quan sát mô tả hình ảnh hiển thị và không xác nhận phần mềm, thiết lập máy quay hay nguồn tạo âm thanh của tác giả.

### A. Ricks Clips · Why Perfect Railroads Don't Work

Bản kiểm tra dài 65,17 giây, 360×640, 30 fps. Mở bằng hành động phi lý kèm một con số, cho người xem thấy lựa chọn tưởng như tốt hơn thắng trước, rồi quay lại đúng chi tiết vật lý ban đầu để đổi cách hiểu. Caption tiếng Đức tự động có đoạn lặp do cuộn phụ đề. Bảng chỉ diễn giải ý, còn caption tiếng Anh nhìn thấy trực tiếp trên khung hình. [Video gốc](https://www.youtube.com/shorts/7xS87iActkU)

| Mốc nguồn | Hình ảnh và cách đặt máy | Chức năng kịch bản |
|---|---|---|
| 00:00–≈00:03,5 | Kỹ sư cưa sát ray ở tiền cảnh. Đèn tàu ở xa xác lập trục phối cảnh. Cắt sang ray cạnh vách đá, dùng tàu lướt sát camera để tăng cảm giác chiều sâu. | Mở ngay bằng hành động và chi tiết khoảng cách. |
| ≈00:03,5–00:08,5 | Toàn cảnh hẻm núi, hai đầu cầu và giàn giáo. Khung đi gần đầu dầm rồi nhìn vào vùng sâu màu xanh, có nhân vật nhỏ làm mốc tỷ lệ. | Từ một khe ray mở ra hai phương án và quy mô cuộc đua. |
| ≈00:08,5–00:13,5 | Chuyển qua mặt bằng vàng sáng, tiến vào ga có biển thông báo, sau đó lộ nhóm kỹ sư trên dầm. | Đặt phần thưởng, xác định nhân vật cần theo dõi. |
| ≈00:13,5–00:21,5 | Góc thấp dọc ray, rồi cận người quản lý cúi sát khe. Khung trở về tầm nhân vật khi mặt chuyển tím và hơi trắng hiện lên. Giữ kỹ sư và quản lý trong cùng địa lý. | Cho lời phàn nàn một đối tượng rõ ràng. Kỹ sư giữ quyết định. |
| ≈00:21,5–00:31 | Ray trên cầu có nhịp gối và đoạn nối nhìn được. Chuyển từ khung nhìn qua cửa sổ vào khoang đỏ ấm, sau đó cắt sang hành khách nhìn qua cửa sổ tàu còn lại. | Dùng hai trải nghiệm tương ứng để công bố người thắng tạm thời. |
| ≈00:31–00:36 | Tờ báo xuất hiện trước mặt nhân vật ở ga. Khung rộng hơn cho thấy khách đổi tuyến. | Hậu quả cụ thể của điểm yếu ban đầu. |
| ≈00:36–00:44 | Nhiệt kế và lịch vào khung trước. Hạ góc về ray, giữ khe ở cùng vùng nhìn khi lần lượt cho đồng xu và giấy đi vào. | Tạo phép thử theo thời gian. Vật đo dạy cơ chế nhanh hơn một đoạn giải thích. |
| ≈00:44–00:48 | Hai người đứng sau ray trong trung cảnh. Vách đá cam, đường ray và dụng cụ đo vẫn định vị cùng nơi. | Phản ứng của quản lý giữ lại phán đoán cũ thêm vài giây. |
| ≈00:48–00:54,4 | Dọc tuyến liền mạch, chuyển gần ray trong nắng. Sắc hồng-vàng hiện trên ray. Máy tiến tới nhân vật dưới ô. | Chuyển qua nhánh song song và làm sức ép hiện ra trước khi giải thích kết cục. |
| ≈00:54,4–00:59,4 | Cận kỹ sư, cắt sát mặt ray để thấy hai đầu chạm, rồi khung rộng hơn theo ray cạnh vách. | Khép chi tiết gieo từ giây đầu. |
| ≈00:59,4–01:05,17 | Toàn cầu dưới ánh hoàng hôn, chuyển về trục ray hướng tàu tiến. Cận dạng chữ S của ray, cắt ra bên hông cầu rồi phản ứng cuối. | Đảo kỳ vọng bằng một biến dạng thấy rõ, kết ngay sau hậu quả. |

Tách hình thành ba lớp. Cảnh nền và đạo cụ có phối cảnh, che khuất và parallax rõ. Nhân vật có mặt phẳng kiểu hình vẽ, đầu sáng viền đậm và tay chân gọn. Đây là cách hình **trông** trên bản tải. Phần mềm dựng và mức xử lý AI của nguồn chưa được xác nhận. Tên báo, bảng ga và lịch có vị trí trong thế giới cảnh. Caption nhỏ màu trắng viền đen bám giữa, thường hiện một cụm ngắn ở vùng khoảng 64–72% chiều cao tính từ trên xuống. Có cắt thẳng và những đoạn chồng hình ngắn, chẳng hạn gần 11,5 và 31 giây. Giữ nhịp lời dẫn theo hành động. Kiểu giọng, BPM, thư viện nhạc và timecode SFX của bản nguồn còn để mở.

**Áp dụng cho teaser.** Mở bằng hai câu trả lời gần như đồng điểm, cho khán giả thấy một cách đặt trọng số có vẻ hợp lý, rồi đổi đúng một trọng số để lật xếp hạng. Dùng cùng thẻ trả lời và cùng bố cục ở hai lần đọc. Mức bám tham chiếu nằm ở nhịp, độ rõ của staging và cách gieo rồi thu chi tiết. Dùng băng chuyền chấm điểm, thẻ rubric và thẻ trả lời do project tự thiết kế.

### B. 3Blue1Brown · How I animate 3Blue1Brown

Bản kiểm tra dài khoảng 53:40, 1280×720, 30 fps. Đây là video hậu trường Manim với Ben Sparks. Grant Sanderson xác nhận họ dựng ví dụ mở đầu rồi làm Lorenz attractor bằng thư viện của tác giả. Tư liệu gốc gồm talking head, ghi màn hình code và preview, khung quay hai người trong picture-in-picture, cùng hoạt họa toán. Deck và video project dùng quy trình dựng hình toán đã quan sát. [Video gốc](https://www.youtube.com/watch?v=rbu7Zu5X1zI) · [Bài viết của Grant Sanderson](https://3blue1brown.substack.com/p/how-i-animate-3blue1brown) · [Mã nguồn các video](https://github.com/3b1b/videos)

| Mốc nguồn | Hình ảnh hoặc nội dung xác nhận được | Quyết định cho project |
|---|---|---|
| 00:00–00:29 | Grant nói thẳng vào camera. Khoảng 00:03–00:06 cắt vào hình giao thoa có chiều sâu, rồi trang Manim. Khoảng 00:17–00:26 preview Lorenz cạnh editor đổi màu và góc nhìn. | Cho thấy trạng thái kết quả sớm. Quay lại dựng từng phần sau đó. |
| 02:26–10:33 | Editor, cửa sổ preview và PiP. Hình đơn giản xuất hiện trong preview sau thay đổi code. Một đoạn xen cho thấy cảnh quang học phức tạp hơn. | Thử riêng một đối tượng, một trục và một chuyển động trước khi dựng cả cảnh. |
| 10:42–13:56 | Giới thiệu Lorenz, chuyển sang trục 3D, hệ phương trình và cách tiếp cận nghiệm số. | Với RSS, đặt trục và mẫu tính trước khi cho mặt cong chuyển động. |
| ≈28:53–34:30 | Presenter giải thích thao tác. Gần 33:00 trở về preview Lorenz trên trục. Lời thoại đoạn 33–34 phút giải thích vì sao đổi góc giúp nhìn chiều sâu và cách lưu, nội suy tư thế camera. | Orbit một lần khi cần xác nhận valley có độ sâu. Trở lại mặt phẳng đọc trục và hệ số. |
| 37:38–44:38 | Quay về trao đổi rồi render. Khoảng 41:42 thấy quỹ đạo và khung xem cạnh mã. Gần 44:25 có một điểm phát sáng trên không gian trục. | Khống chế camera như đối tượng có trạng thái. Chạy preview ngắn và chốt frame trước khi render. |
| 44:50–53:40 | Tài liệu, ví dụ biểu thức và editor quay lại. Lời thoại gần 49:40 đề cập việc làm nổi từng ký hiệu, rồi 50:38 mở repo mã nguồn. | Cho highlight đi theo đúng hạng tử đang được nhắc. Sau khi nói xong, trả các hạng tử về một hệ màu chung. |

### C. median · Toán Học Sau 30,000 Năm - Chúng Ta Đã Đi Xa Đến Mức Nào?

Bản kiểm tra 19:34, 1280×720, 60 fps. Nền gần đen với kết cấu nhẹ, nét và hình hầu hết đơn sắc, chữ ít. Lời dẫn tiếng Việt gom lịch sử thành từng ví dụ cụ thể. Hình ở giữa khung có thời gian đứng yên. Thanh mốc thời gian mảnh gần mép dưới giữ người xem định vị xuyên qua các chương. [Video gốc từ 0:07](https://www.youtube.com/watch?v=rSl058GE1OU&t=7s)

| Mốc nguồn | Hình ảnh và hướng dàn cảnh | Áp dụng |
|---|---|---|
| 00:02–00:06,5 | Vòng tròn có dấu cộng hiện trước. Trục và đường cong xuất hiện kế bên. Góc nhìn chính diện và khoảng trống giữ nguyên. | Cho biểu tượng HelpSteer2, judge, hồi quy hiện tuần tự trên cùng lưới. |
| **00:07–00:12** | Quanh 0:07, hai dấu hiệu đầu đã có. Tam giác xuất hiện rất mờ ở ô thứ ba rồi rõ hơn trong khoảng 0:07,5–0:08. Sau một nhịp giữ, hình hàng dưới bắt đầu xuất hiện khoảng 0:11–0:12. | Cho ba biểu tượng đi vào theo lời kể. Đặt neo trước, vẽ thêm nét tại chỗ, rồi giữ khung khi người xem nối ý. Dùng làm test shot của deck và clip 01. |
| ≈00:36–03:14 | Xen khung tư liệu xám, ký hiệu đếm, số 60, hình tròn phân phần và bản đồ ký hiệu. Dưới cùng còn dấu mốc. | Xen một hiện vật/đại lượng với một sơ đồ. Giữ nguồn tư liệu dưới đồ thị. |
| 04:14–07:28 | Thử đọc hệ chữ số rồi chuyển sang chân dung, bản đồ và phương trình. Dùng chữ lớn cho đại lượng đang được nói. | Khi đặt cụm số lên slide, chỉ làm sáng số đang đọc. |
| 10:17–11:06 | Hai chân dung dẫn tới bài toán vận tốc và diện tích. Cùng khối giữa chuyển qua đồ thị rồi cặp đạo hàm, tích phân. | Đưa hai nhánh phương pháp về cùng một đối tượng trục trước khi đặt tên. |
| 12:55–14:19 | Chân dung, hai đường, hình phẳng và hình cong, sau đó mesh dạng dây. | Dùng camera trực diện lúc so đường, dành chiều sâu cho chỗ đổi mô hình hình học. |
| 14:56–17:57 | Chuyển giữa ký hiệu vô cực, đối chiếu tập hợp, cụm công thức, chân dung và dải ô máy Turing. | Giữ cùng trục nhìn khi tăng mức trừu tượng. |
| 18:21–19:22 | Các ô sơ đồ lịch sử lắp dần thành cụm tổng hợp. Một số ô vẫn trống lúc mới chuyển cảnh. | Kết seminar bằng bản đồ bốn câu hỏi đã tích lũy, mỗi ô giữ một phát hiện. |

Có chân dung và khung tư liệu nằm trong montage. Nguồn/licence từng ảnh, phần mềm dựng, nguồn nhạc, voice model và BPM chưa được xác nhận. Caption tự động ghi nhận âm nhạc ở phần kết, còn chữ nhìn thấy trong video chủ yếu làm nhãn ý và mốc. Với seminar, dùng mô hình hình học tự dựng, số liệu R và đồ họa của project cho vai trò tương ứng.

## 2. Mạch nghiên cứu và các số được phép lên hình

Graphify lập đồ thị tạm từ AST và năm tài liệu dự án, rồi truy vấn các cụm `helpsteer rubric halo stability scaling` và `seminar geometry remedies`. Đồ thị hợp nhất có 150 nút, 268 cạnh, 12 cộng đồng. Trình chạy không trả thống kê token của lượt trích ngữ nghĩa. Dòng dữ liệu và phép phân tích bên dưới được đối chiếu thêm với mã nguồn.

| Khâu | Nội dung cần thể hiện | Nguồn |
|---|---|---|
| Dữ liệu | 2.000 câu trả lời HelpSteer2. `Y_true = helpfulness` của người chấm, giá trị 0–4. Hai lượt Clef-flash 9B và Clef 27B xuất điểm 10 rubrics mỗi lượt. Bốn nhãn `human_*` dùng trong audit riêng. Python lấy mẫu, chấm và xuất CSV, R làm thống kê. | [Trích rubric](../python_preprocess/extract_features.py#L281) · [Chuẩn bị R](../r_analysis/00_data_prep.R#L96) |
| RQ1 | Một intercept cộng đủ bốn cột domain có hạng 4/5 vì tổng các chỉ báo bằng 1. Dùng `General_QA` và `Short` làm mức tham chiếu. So khối bằng partial F với `Y_true` làm đáp ứng. Domain cho F(3,1582) = 10,447, p = 8,32×10⁻⁷. Length tier cho F(2,1582) = 2,738, p = 0,065. Trình bày tương tác `X4_depth × Task_Domain` trước và sau centering bằng trung bình tập train. | [Chẩn đoán](../r_analysis/01_dummy_and_diagnostics.R#L226) · [RQ1](../r_analysis/final_report.qmd#L169) |
| RQ2 | 10 rubric Clef-9B để chẩn đoán toàn bộ. Baseline bốn nhãn người và bốn proxy judge dùng cùng hàng để so max VIF, 1,34 → 7,34. Đối chiếu `human_correctness/coherence/complexity/verbosity` với `X1_correctness/X3_coherence/X4_depth/X8_conciseness`. Giữ nguyên dấu khi xuất ma trận và dùng đúng định nghĩa gap trong R. | [Ánh xạ](../r_analysis/00_data_prep.R#L35) · [4×4](../r_analysis/01_dummy_and_diagnostics.R#L57) |
| RQ3 | Split 80/20 theo domain, seed 42, có 1.598 train và 402 test. So OLS, Ridge, Lasso, Elastic Net và PCR trên cùng 10 folds của train. PCR dùng PC đã chọn bằng CV, xuất PC1–PC3 loadings, đổi hệ số về feature space. Bootstrap 1.000 lượt lấy lại cặp hàng `(Xᵢ,Yᵢ)` từ train. | [Model và PCR](../r_analysis/02_models_and_pcr.R#L94) · [Pairs bootstrap](../r_analysis/03_beta_stability_bootstrap.R#L23) |
| RQ4 | 9B và 27B trên cùng split và seed bootstrap. $\kappa$ 12,98 → 13,39, số hệ số OLS trái dấu tương quan biên vẫn 3/10. Độ rộng CI OLS trung bình trên thang gốc 0,691 → 0,475. So đồng thời $\hat\sigma^2$, VIF theo tiêu chí và độ phân tán $S_{xx}$. | [Scaling audit](../r_analysis/04_scaling_halo_effect.R#L30) · [RQ4 và cách tính](../r_analysis/final_report.qmd#L462) |

Khi dựng số thực nghiệm, đọc từ kết quả R chạy với `real_clef_reward.csv`. Chặn video số liệu khi CSV thiếu hoặc bị gắn cờ mock. Chặn riêng phần 27B khi thiếu các cột thật. Ghi provenance gồm tên estimator, split, tập tiêu chí, đơn vị, file nguồn và trạng thái. R giữ full precision. Three.js chỉ vẽ và làm tròn khi hiển thị. Ví dụ giảng dạy có nhãn **Minh họa** kể cả khi dùng một giá trị tương quan đo được làm mốc.

- Với dữ liệu đã chuẩn hóa và hai predictor, `corr(X1,X2) = cos θ`. Khi dùng số 0,929 làm mốc thực nghiệm, gọi tên đúng cặp `X2_relevance` và `X6_instruction_following`. VIF của mô hình minh họa hai predictor bằng `1/(1-r²)`, khoảng 7,32 tại mốc đó. Max VIF 7,34 thuộc mô hình **bốn** proxy. Trong full model dùng $\mathrm{GVIF}^{1/(2Df)}$ cho factor, và condition number trên thiết kế theo đúng chuẩn hóa của R.
- Phân biệt dấu hệ số riêng phần với dấu tương quan biên và với tỷ lệ bootstrap. Với RQ3B, code đếm các hệ số resample có dấu đối nghịch dấu tương quan biên, rồi báo tỷ lệ đúng bằng 0 riêng. Mức 36,4% → 4,62% là trung bình qua 10 rubrics cho OLS và Lasso trong audit này. Giữ ranh giới 0 và nhãn phương pháp trên forest plot.
- Với `Aᵢ = (Rᵢ − μ)/(σ + ε)`, phép `R′ = aR + b`, `a > 0`, giữ thứ tự trong nhóm có phương sai dương. Với $\varepsilon=0$, giá trị $A_i$ cũng giữ nguyên đúng. Với epsilon dương cố định, mỗi advantage được nhân cùng hệ số `a(σ+ε)/(aσ+ε)`. Trong ví dụ có thể chọn epsilon 0 và ghi rõ. Khi đổi một hệ số rubric, thứ tự **có thể** đổi. Dùng từ *rủi ro tín hiệu thưởng lệch* cho hàm ý GRPO vì repo đánh giá reward model trên HelpSteer2.
- Với $\mathrm{Var}(\hat\beta_j) = \sigma^2 \mathrm{VIF}_j / S_{xx,j}$, vẽ ba phần của cùng một hệ số trước. Tỷ lệ gần 1,54× trong báo cáo là tỷ lệ **trung bình** $S_{xx}$ trên bộ rubric và tập train chung. Lấy trung bình phương sai của 10 rubric trong từng bộ, rồi chia hai giá trị. Trên cùng train set, hai phương sai phần dư OLS lần lượt khoảng 1,245 và 1,104. Khoảng tin cậy percentile bootstrap là kết quả đo trực tiếp. Công thức phương sai OLS giúp đọc xu hướng.
- So sánh RQ2 là mô tả trên các proxy và cùng bộ mẫu. Dùng shared backbone làm giả thuyết cơ chế. Dùng nhãn “proxy” cho depth–complexity và conciseness–verbosity, vì hai cặp này khác construct hoặc chiều đánh giá. So sánh RQ4 áp dụng cho hai mô hình Clef đang xét.

## 3. Hiện trạng trong thư mục seminar

Năm clip Manim đang có ở [assets/videos](assets/videos), 1280×720, 30 fps, không có track âm thanh. Độ dài lần lượt là 13,3 s, 14,6 s, 10,6 s, 12,3 s và 9,7 s. Bản nối dài 60,5 s. Đã xem contact sheet cách 2 s của bản nối. Năm clip cho thấy đúng các chủ đề cần giữ. Kiểu card song song, header dài và nhiều KPI cùng lúc khiến hình khó đọc khi chiếu nhỏ. Khi dựng tiếp, đưa thí nghiệm hoặc biểu đồ ra giữa và chỉ đưa công thức lên khi nó trả lời câu hỏi đang nêu.

Ở thời điểm lập đặc tả lần đầu, deck nguồn có 15 frame, năm ảnh poster dẫn đến MP4 ngoài tại slide 3, 5, 8, 10 và 12. PDF ở thời điểm đó chỉ có một trang. Log hiện có xác nhận lỗi `Undefined color 'amber'` ở biểu thức phương sai tại slide 2. Khi triển khai deck, đổi biểu thức sang token đã định nghĩa hoặc khai báo token `amber` dựa trên palette, build vào thư mục kiểm tra trước và xác nhận đủ trang. Trong bản thử tạm, dùng `ochre` thay `amber`, trỏ trực tiếp tới các file IBM Plex Mono đã có vì XeLaTeX thử nghiệm không nhận tên họ font, và escape dấu `&` bên trong ô nội dung “Stratified sampling & Clef 9B/27B inference” ở slide cuối. Dấu `&` giữa hai cột vẫn làm dấu phân cột. Bản thử sau ba thay đổi build đủ 15 trang. Contact sheet cho thấy khung 3, 5, 7, 8 và 12 còn tràn hoặc chạm chân trang. Đưa phần diễn giải dưới poster về speaker notes, giữ chart/poster trên vùng nội dung và dựng lại contact sheet trước khi xác nhận bố cục. Giữ nguyên liên kết poster trong bản đang dùng cho đến khi năm clip mới thông qua QA. [Deck hiện tại](deck/seminar_deck.tex) · [Lời dẫn hiện tại](presenter_notes.md)

## 4. Hệ hình ảnh dùng chung

**Không gian.** Một bàn thí nghiệm chấm điểm. Hai vật thể lặp lại là thẻ câu trả lời và dấu chấm biểu diễn hệ số hoặc số đo. Khi sang biểu đồ, thẻ đứng yên ở mép rồi biến thành dấu mốc tại đúng vị trí. Quỹ đạo của dấu chấm ở clip 01, 02 và 04 giúp người xem nhận ra cùng một vấn đề. Mốc 0 dùng cùng nét và cùng tên trong mọi cảnh có dấu hệ số.

| Thành phần | Giá trị đề xuất cho tác phẩm |
|---|---|
| Clip seminar | 1920×1080, 60 fps, 16:9. Mỗi clip mở bằng poster đã có nội dung. Chừa tối thiểu 96 px hai cạnh và 64 px phía trên. Ưu tiên đồ thị và công thức ở khoảng 65–75% chiều ngang. |
| Teaser | 1080×1920, 60 fps, 9:16, 60 s. Dựng lại bố cục bằng camera và anchor riêng. Giữ hình chính trong x=90–900, y=240–1360. Caption đặt khoảng y=1240–1380, dịch nhẹ nếu giao vật thể. Thử xem ở 360×640. |
| Nền video | Graphite `#101419`, mặt bàn `#202830`, nét phụ `#51606A`, chữ `#F2F1EC`. Tăng bề dày nét khi xuất chiếu. Nhiễu nền tĩnh, tối đa khoảng 2% biên độ luma và tắt nếu mã hóa làm bẩn nét. |
| Màu có nghĩa | Cyan `#54C2DB` cho đường/thẻ đang được theo dõi. Ochre `#D9A253` cho đại lượng hoặc nhóm so sánh. Coral `#E78477` chỉ đánh dấu hệ số nghịch dấu hoặc điểm rủi ro. Văn bản vẫn gọi tên series. Khác kiểu gạch/marker khi cần phân biệt 9B và 27B. |
| Chữ | Avenir Next cho headline và caption, IBM Plex Mono cho mã và số đang chạy, CMU Serif cho thân PDF. Cỡ 64–80 px cho headline ở 1080p, 40–52 px cho phát hiện chính, 28–34 px cho trục, ít nhất 24 px cho nguồn. Dùng font được phép đóng gói, xác nhận đủ dấu tiếng Việt và ký hiệu toán. |
| Vật liệu | Mesh hộp bo nhẹ, cạnh kim loại mờ, bề mặt in nhám, key từ trên-trái, fill lạnh yếu, contact shadow để thấy thẻ cách mặt bàn. Chart dùng vật liệu phẳng dễ đọc. Điều chỉnh tương phản theo frame thực tế. |
| Camera | Hệ Y-up, +X là hướng kể chuyện và mặt sàn XZ. Toàn 3D dùng vertical FOV 32–40°, cận 28–34°. Đồ thị và công thức dùng orthographic. Cut giữa camera tại mốc có chủ đích. Giữ neo trái/phải khi đổi cỡ cảnh. |
| Motion | Keyframe theo frame. Nét vẽ từ neo tới đầu mút. Hold 0,6–1,1 s sau lúc hình chính ổn định. Dùng `smoothstep` cho một reveal chậm, `easeOutCubic` cho thẻ vào vị trí. Dùng linear cho chuyển động biểu diễn thang thời gian đều. |

Caption teaser dùng chữ trắng đậm, viền tối 3–5 px tại 1080 px ngang, 2–5 từ một cụm, tối đa hai dòng. Khóa mốc sau khi có VO. Slide và clip ngang dùng nhãn giải nghĩa ngắn. Phụ đề ngang xuất track riêng để người thuyết trình điều khiển, chỉ hiện trên bản chia sẻ có VO. Đọc thoại giọng Việt tự nhiên, cho khán giả thời gian nhìn dấu, đọc số đúng phạm vi. Nhạc nền có thể được tổng hợp nhẹ bằng code cho teaser nếu có ích cho nhịp. Bản seminar có mix VO và bản sạch để nói trực tiếp. Ưu tiên tiếng nói. SFX dùng hai cue hữu ích gồm tiếng thẻ chạm ở lần đổi thứ tự và tiếng click khi đối tượng qua mốc 0. Mức mix tham chiếu cho bản có tiếng là −16 LUFS-I và true peak ≤ −1 dBTP.

### Bố cục slide và biên tập lời

1. Giữ một hệ lề cho deck, tương đương 6–8% bề ngang. Tiêu đề là kết quả hoặc câu hỏi cụ thể. Phần kết luận chính nằm ở cùng vị trí qua các slide. Khi cần hai panel so sánh, dùng chung scale, nhịp lề và marker.
2. Slide bằng chứng dùng nền giấy `#FAFAF8`, chữ `#111827` và màu đậm đủ tương phản trên nền sáng. Slide mở, các slide chiếu clip và slide kết dùng nền tối theo video. Đặt ảnh poster có cả đối tượng lẫn title. Vùng click rộng cùng nhãn rõ, chẳng hạn `Play 30 s`.
3. Mỗi slide có một điểm nổi. Dời KPI thừa, chữ trong viên nang và thuật ngữ đã xuất hiện ở title ra khỏi khung. Chuyển bảng đầy đủ sang backup. Chi tiết nhận diện của seminar là dấu chấm chạy qua mốc 0 và thanh tiến trình RQ1–RQ4 trên slide mở chương hoặc tóm tắt. Trang bằng chứng giữ chân trang cho mẫu, đơn vị và nguồn.
4. Biên tập theo thứ tự khoảng cách, màu, nhãn, chữ, bố cục, hình rồi chuyển động. Đọc thoại thành tiếng ở tốc độ thật. Mỗi câu hoặc đưa thêm thông tin, hoặc bảo người xem nhìn đúng vật. Ví dụ dùng “Giữ nguyên hai câu trả lời. Đổi trọng số clarity từ dương sang âm. Xem thẻ nào lên trước.” Với kết quả, dùng “Độ rộng CI OLS trung bình giảm từ 0,691 xuống 0,475.” Các giá trị minh họa có thể thay bằng số khác nếu vẫn thỏa ví dụ đã khóa.
5. Kiểm tra ngôn ngữ cho cả hai bản. Giữ nguyên nghĩa thống kê, tên mô hình, số đo và mốc thời gian. Xóa câu quảng cáo, câu đệm, kết luận lặp và chữ in hoa dùng để tạo kịch tính. Nhãn phương pháp, cảnh báo dữ liệu và chữ trên trục vẫn hiện khi tắt âm thanh.

| Slide | Tiêu đề đề xuất | Bố cục và thời điểm |
|---|---|---|
| 1 | When AI judges agree too much | Hai thẻ trả lời với cùng hai điểm sát nhau. Dùng hình làm câu hỏi mở, cắt KPI ở chân. |
| 2–3 | Correlated predictors flatten the RSS valley | Slide 2 đặt công thức Faraway với ba hạng tử. Slide 3 dành phần lớn khung cho poster clip 01. Sau clip giữ contour và một chú thích. |
| 4–5 | Coefficient signs can change the reward ranking | Slide 4 cho GVIF, điều kiện và ngưỡng 0 dưới dạng ba bước kiểm tra. Slide 5 chiếu clip 02 rồi giữ thứ tự A/B đã đổi. |
| 6–7 | Helpfulness comes from humans · Task domain still matters | Lần lượt đi từ đường dữ liệu và anti-leakage sang dummy trap và partial F. Có gần trọn một khung cho đẳng thức cột, rồi một chart so GVIF trước/sau centering. |
| 8–9 | The matched Clef rubrics have higher VIF | Slide 8 mở clip 03. Slide 9 dùng đúng heatmap thật, bật lần lượt các ô cùng hàng hoặc cột khi thảo luận depth. |
| 10–11 | Ridge narrows intervals · Lasso reduces opposite signs | Slide 10 mở clip 04. Slide 11 giữ forest plot, trục 0 và dấu chính. Tách bảng CV đầy đủ khỏi điểm đọc chính. |
| 12–13 | 27B narrows intervals while collinearity persists | Slide 12 mở clip 05. Slide 13 dùng ba dòng có thang riêng cho condition number, CI width và Ridge Test R². Ghi rõ hai mô hình trên cùng split. |
| 14–15 | What to check before using the weights | Slide 14 ráp các ô RQ. Slide 15 giữ bản đồ nguồn R/Quarto và link video. |

## 5. Prompt dựng video bằng code

Giao cho agent dựng phim từ mục 1–4 và shot list dưới đây. Tạo scene, mô hình, vật liệu, chuyển động, chữ và biểu đồ bằng Three.js. Bàn chấm, trục, thẻ, funnel và dấu chấm là hình học procedural. Dùng trục, mặt lưới và marker 3D cho chính hình học cần nhìn. Caption và công thức là lớp chữ riêng, rasterize ở kích thước đầu ra nếu cần, sao cho dễ đọc và có thể xuất phụ đề. Nguồn hình ảnh trong tác phẩm gồm hình học tự tạo và dữ liệu đã qua R. Dùng giọng đọc tiếng Việt của người thuyết trình hoặc giọng tổng hợp được cấp phép. Đối chiếu với ba URL trong mục 1 để kiểm tra nhịp dựng, cách đặt neo, khoảng nghỉ và cách đổi cỡ cảnh.

**Quy ước shot.** Thời gian tương đối đầu clip, khoảng `[in,out)`. Ký hiệu `P35` là perspective với vertical FOV 35°, `O` là orthographic. Tốc độ camera tính từ các mốc của shot. Tại thời điểm cùng thẻ đổi vai trò, dùng match cut giữ anchor gần cùng vị trí. Với cảnh nhìn dọc bàn, dấu điểm trên sàn hoặc một thẻ còn lại làm mốc tỷ lệ. Track tiếng và caption ưu tiên vào đúng động từ trong lời thoại mẫu. Có thể điều chỉnh cue trước khi khóa render, giữ nguyên tổng thời lượng. Ba đồng hồ có vai trò riêng. Thời gian trong câu chuyện đi từ lúc chấm thẻ đến lúc đo lại độ ổn định trên mẫu train. Thời gian người xem thấy là 32–50 giây mỗi clip ngang và 60 giây ở teaser. Nhịp dựng đi theo cue lời và chuyển động. Khi có nhạc code-only, có thể dùng lưới thử 100 BPM (36 frame/beat ở 60 fps) rồi giữ các cue đọc số theo lời. Nhạc không quyết định mốc thống kê.

### 01 · Multicollinearity geometry · 32 s · Slide 3

| In–out | Khung, máy và chuyển động | Đầu → cuối, hold và cue lời |
|---|---|---|
| 00–04 | Cận ba phần tư trên bàn, P34, nét vào thẻ. Dolly vào 10% trong 2,6 s. | Hai thanh điểm sát nhau vẫn thấy được số. Cả hai mô hình tô gần cùng dự đoán. Hold hình 0,8 s. “Điểm dự đoán gần như nhau. Hệ số thì sao?” |
| 04–10 | O chính diện. Hai vector xuất phát cùng gốc ở trái. Camera đứng. | Vẽ vector thứ nhất, giữ neo 0,6 s, vẽ vector thứ hai. Quay vector thứ hai từ 90° tới ≈21,7°. Sau khi góc dừng mới hiện correlation. Dòng chân hình ghi “Ví dụ hai predictor”. |
| 10–18 | Toàn ba phần tư P38. Orbit ngang theo cung 22° trong 5 s, giữ khoảng cách và look-at. | Mặt RSS rộng thành valley hẹp theo hình học đã khóa. Ưu tiên chủ thể ở giữa. Nét contour mỏng trên mặt và dấu mốc beta giữ vai trò neo. “Mô hình phân biệt hai cột kém hơn khi chúng gần cùng hướng.” |
| 18–27 | Cắt cùng dấu chấm sang O nhìn thẳng mặt phẳng hệ số. | Dấu lần lượt đứng ở hai nghiệm demo hai phía của beta₂=0. Chiếu đường gạch vuông góc xuống mốc 0. Hold 1 s cho mỗi phía, vùng thay đổi RSS dùng cùng thang. “Xê dịch một chút dọc đáy valley là đủ để đổi dấu.” |
| 27–32 | O giữ trục. Ô góc và con số thu về góc trống. | Nêu VIF khoảng 7,32 trong ví dụ hai predictor, giữ hình cuối 1,2 s. Dấu chấm ở mốc 0 tạo điểm nối sang clip 02. |

Cấu tạo mặt cho hai biến chuẩn hóa dùng `ΔRSS/n = Δβᵀ [[1,r],[r,1]] Δβ` với giả thiết chuẩn hóa với phương sai tổng thể. Khi dùng chuẩn hóa độ lệch mẫu, thay n bằng n−1 hoặc ghi công thức tỉ lệ. Tạo contour bằng cùng quadratic form. Với hai predictor đã chuẩn hóa, dấu của beta₂ theo dấu của `r(y,x₂) − r(x₁,x₂)r(y,x₁)` khi |r| < 1. Biểu diễn điều này bằng hai lần fit minh họa bên mốc 0 và cho thấy hai nghiệm có RSS gần nhau. Giá trị riêng theo hai hướng là 1±r. Cho nghiệm demo đi dọc hướng phẳng `(1,−1)`. Hai vế ví dụ giữ cùng hệ trục. Giới hạn miền vẽ mặc định ở r từ 0 đến 0,9291708, cùng tọa độ cho từng r. Chọn sẵn cửa sổ β₁, β₂ từ −1,5 đến 1,5 để cut sang O mà dấu chấm giữ đúng vị trí. Tại r=1, diễn giải mất hạng và fit OLS không duy nhất thay vì hiện giá trị VIF hữu hạn.

### 02 · GRPO reward ranking · 36 s · Slide 5

| In–out | Khung, máy và chuyển động | Đầu → cuối, hold và cue lời |
|---|---|---|
| 00–05 | Cận cạnh thẻ A/B, P32. Truck +X 0,7 đơn vị trong 2,4 s. | Thẻ A và B đi vào cùng thước 0–4, cạnh thẻ thứ ba giữ làm thước. “Hai câu trả lời gần điểm nhau. Một câu rõ hơn.” |
| 05–12 | O trên bàn, camera tĩnh. | Từng rubric bật theo lời. A và B nằm ở cùng thứ tự trước và sau `2R+5`. Dùng hai thang rõ đơn vị. Hold 0,7 s ở reward rank. |
| 12–19 | O chính diện, cỡ trung, focus vào dải advantage. | Nhóm ba thẻ sang trục advantage. `ε=0` trên ví dụ. “Cộng đều hay nhân cùng một số dương vẫn giữ thứ tự.” Giữ anchor và vạch 0. |
| 19–27 | Cận P30, dolly vào 12% trong 3 s, look-at cố định ở thanh clarity. | Thanh hệ số đi qua 0. Thẻ A/B đổi vị trí sau khi frame công thức kết thúc. Cắt hoặc click tại lần chạm 0, chỉ đánh màu coral khi dấu âm xuất hiện. |
| 27–36 | O cùng bảng xếp hạng, đứng máy. | A/B trước và sau đặt cạnh nhau cùng chiều đọc. Highlight thay đổi thứ tự, hold 1,3 s. “Khi cách cho điểm đổi thứ tự, tín hiệu thưởng cũng đổi.” |

Giá trị minh họa có thể dùng trực tiếp. A có (correctness 3, clarity 4), B có (3, 2), C có (2, 2). Chọn beta correctness 1 và beta clarity ban đầu 0,25. Reward là [4, 3,5, 2,5]. Đổi beta clarity sang −0,25, reward thành [2, 2,5, 1,5]. Trên clip, ưu tiên thang mô phỏng phù hợp cho cả `2R+5`, giữ 0–4 ở thước reward gốc và 0–14 ở thước reward đã biến đổi. Lấy trung bình và độ lệch chuẩn nhóm theo một quy ước đã ghi. Có thể xuất sẵn ba trạng thái minh họa bằng R hoặc dùng giá trị số đóng gói từ ví dụ này, với phép biến đổi affine thể hiện bằng cùng thứ tự thẻ. Đây là ba thẻ giảng dạy, tách khỏi mẫu thực nghiệm.

### 03 · Natural correlation and judge Halo · 44 s · Slide 8

| In–out | Khung, máy và chuyển động | Đầu → cuối, hold và cue lời |
|---|---|---|
| 00–06 | Toàn bàn P35, dolly vào 8% để thấy một response ID. | Cùng một hàng đi tới hai nhánh. Giữ ID ở giữa. “Ta lấy cùng các câu trả lời và đối chiếu hai cách chấm.” |
| 06–13 | O, camera cố định theo lưới kiểu median. | Bốn nhãn người và bốn proxy judge vào theo cặp, lần lượt vẽ nét. Human helpfulness đi vào target riêng. |
| 13–22 | Góc ba phần tư P38, pedestal hạ 0,6 đơn vị trong 4 s để đọc hàng thẻ. | Nhánh judge cho thấy bốn thanh chuyển cùng chiều, có dòng “Minh họa cơ chế”. Hạ camera dừng trước khi đọc số. |
| 22–34 | O chính diện, khóa scale. | Hiện ma trận 4×4 thật với chú thích biến. So max VIF 1,34 và 7,34 trên hai chấm cùng trục, sau đó giữ 1 s. “Trên bộ bốn proxy, VIF lớn nhất cao hơn khoảng năm lần rưỡi.” |
| 34–44 | O, đổi trạng thái bằng cắt, giữ vị trí đồ thị. | Reveal 10 rubric riêng và làm sáng 3 dấu đối nghịch dấu biên. Ngắt nhịp ở chữ “toàn bộ 10 rubric”. Kết bằng một trục 0 cho clip 04. |

Trong clip, mô hình baseline chỉ phục vụ audit. Ghi rõ VIF từ thiết kế predictor chứ không từ nhãn helpfulness. RQ1 nằm trên slide 7, trước video 03. Nếu cần một animatic đặt ở slide 7, dùng ba click build Beamer gồm `1=ΣD`, giữ lại J−1, rồi xoay giá trị tâm của depth trên cùng đồ thị tương tác. Kết bằng bảng partial F domain và length theo đúng kết quả R.

### 04 · Remedies and bootstrap · 50 s · Slides 10–11

| In–out | Khung, máy và chuyển động | Đầu → cuối, hold và cue lời |
|---|---|---|
| 00–08 | O, khung rộng mặt hệ số từ clip 01, camera tĩnh. | Contour OLS giữ đủ dấu 0. Hình Ridge tròn mở tới điểm tiếp xúc minh họa. “Ridge co cả hai trọng số.” Giữ 0,8 s. |
| 08–16 | O, cùng thang, giữ camera. | Cắt sang ràng buộc Lasso dạng thoi. Một nghiệm chạm trục. Elastic Net dùng đường biên theo đúng phối hợp bình phương và trị tuyệt đối. “Lasso có thể đưa hệ số về đúng 0.” |
| 16–26 | Toàn ba phần tư, P38. Orbit 18° trong 4 s, giữ tâm cloud. | Vẽ các trục PC trực giao, sau đó giảm chiều bằng phép chiếu. Khóa camera ở góc cho thấy chiều sâu và chuyển sang O để đọc. |
| 26–34 | O tại cùng vị trí trục. | Các hệ số PC được chiếu về feature space. Hiện `γ_std = A_l α_l`, giữ 1,1 s. PC1–PC3 loadings trên slide backup có provenance. |
| 34–44 | O khóa trục 0, tịnh tiến trong khung bằng đưa từng hàng vào. | Các row ID được lấy lại cùng X/Y. Sau đó show percentile CI của ba estimator. Hiện lần lượt độ rộng và opposite sign rate, bỏ bớt hàng trong video nếu slide chiếu toàn bộ. |
| 44–50 | O tĩnh. | Giữ OLS 36,4% và Lasso 4,62% cho metric opposite sign trung bình trên 10 rubrics. Cột zero rate riêng trong bảng QA. Nhắc người xem rằng đánh giá dự báo vẫn dùng test. |

Vẽ đủ năm nhãn mô hình trong slide benchmark, dùng thứ tự OLS → Ridge → Lasso → Elastic Net → PCR. Cách đặt penalty hình học thuộc minh họa hai chiều. PCR fit trên các PC đã chọn bằng CV, định hướng dấu của cặp loading/PC nhất quán. Khi dùng số báo cáo cuối, lấy hệ số gốc qua back-projection và unscale với đúng biến/đơn vị. Khi show residuals trên slide 11, cho xem Residuals vs. Fitted và Normal Q–Q với cùng mô hình tham chiếu. Năm dải residual từ target rời rạc cần đọc cùng các dấu hiệu về phương sai và đuôi.

### 05 · Scaling audit · 34 s · Slides 12–13

| In–out | Khung, máy và chuyển động | Đầu → cuối, hold và cue lời |
|---|---|---|
| 00–06 | Toàn bàn nhìn xiên P35, camera truck +X chậm. | Thẻ 9B và 27B ở hai vị trí cố định với cùng row IDs. Chuyển tới O để so. “Hai judge chấm cùng một bộ câu trả lời.” |
| 06–14 | O tĩnh, trục theo share scale trong từng metric. | Vẽ condition number 12,98 và 13,39, sau đó CI OLS 0,691 và 0,475, với nhãn đơn vị tách riêng. Hold 0,9 s trước lời giải. |
| 14–23 | O, khung trung cho phân số Faraway. | Từng hạng tử được làm sáng theo lời. Hình điểm của 27B dàn ra trên cùng thước nếu có R bin counts. Phương án minh họa có nhãn rõ. “Điểm rubric phân tán rộng hơn. Mẫu số Sxx lớn hơn.” |
| 23–29 | O, giữ mốc ở giữa. | Đưa ước lượng residual variance, VIF và Sxx tương ứng từ R. Dùng tỷ lệ trung bình Sxx ≈ 1,54× như một kết quả tóm tắt và giữ chú thích phạm vi. |
| 29–34 | Toàn cụm RQ, O. | Ráp bốn ô RQ bằng draw-on tuần tự. Ô cuối giữ “12,98 → 13,39  ·  0,691 → 0,475” kèm nhãn. Hold 1,2 s cho slide đọc. |

Với dấu 3/10, gọi đúng là *hệ số OLS trái dấu với tương quan biên*. Tách khỏi CI và khỏi trung bình tỷ lệ bootstrap. Backdrop ở cảnh chờ dùng cùng nét mảnh và cơ chế xuất hiện theo nhịp quan sát ở median.

### Teaser dọc · 60 s · Một tình huống, một lần đảo thứ tự

| In–out | Hành động và hướng máy | Lời dẫn trục |
|---|---|---|
| 00–04 | Cận P30 thấy thẻ A/B chạm bàn ngay frame đầu. Dolly nhẹ xuống thanh điểm, cắt trên động tác đặt thẻ. | “Hai câu trả lời gần như đồng điểm.” |
| 04–10 | Toàn xiên P36. Băng chuyền đưa hai rubric về thẻ cùng chiều +X, camera giữ im. | “Điểm clarity và correctness thường cùng tăng trên các câu trả lời tốt.” |
| 10–19 | O, cùng trục qua ba bước. Vector chụm, dấu chấm đi vào valley. | “Khi các điểm đi cùng nhau, hồi quy khó tách phần đóng góp của từng tiêu chí.” |
| 19–27 | Cận P32, dolly vào thanh clarity. Dừng trước mốc 0, giữ một nhịp. | “Bộ trọng số đầu tiên xếp A lên trên B.” |
| 27–39 | Match cut O cùng anchor. Ưu tiên diễn biến theo chiều sâu trong frame dọc. Thẻ A/B đổi vị trí ở cue động từ. | “Đổi một trọng số. B lên trước A. Trong GRPO, thứ tự thưởng của nhóm có thể đổi theo.” |
| 39–51 | O, mở từng ô theo nhịp median. Hiện cặp max VIF 1,34 → 7,34, rồi cặp CI OLS 0,691 → 0,475 với tiêu đề tương ứng. | “Trên HelpSteer2, bốn proxy Clef có max VIF cao hơn baseline người chấm. Lên 27B, CI hẹp hơn dù đa cộng tuyến vẫn còn.” |
| 51–60 | O, camera đứng. Giữ thẻ và mốc 0. Đưa một dòng kết quả và tên project, dứt sau hold 1 s. | “Trước khi dùng trọng số để chấm thưởng, kiểm tra xem dấu có đứng vững khi lấy mẫu lại.” |

Trong teaser, dùng cùng hai rubric correctness và clarity của clip 02. Dùng mức dựng nhanh ở mở đầu và lúc đổi thứ tự, dành khoảng yên cho hai số RQ cuối. Nếu câu thoại không vừa, rút mệnh đề hoặc giảm số liệu đọc thành tiếng. Giữ shot đủ lâu để nhìn một phép so sánh. Dùng ảnh từ preview Three.js cho thumbnail của teaser.

## 6. Cách dựng và kiểm thử

### Timeline và camera

- Tách math demo, dữ liệu thực nghiệm và render thành các file dữ liệu riêng. Cấu trúc shot có `id, startFrame, endFrame, cameraPose, target, keyframes, cueIds, captionIds, dataRefs`. Timeline bắt đầu ở frame 0. Bản xuất duyệt dùng overlay chứa shot ID và timecode. Bản phát tắt overlay.
- Dùng `renderFrame(frameIndex)` làm entry point dựng và chụp. Tính thời gian tuyệt đối `t = frameIndex / fps`. Trạng thái mesh, camera, vật liệu và chữ đều đi từ t. Dùng `AnimationMixer.setTime(tLocal)` cho clip cần keyframe và test seek lùi qua điểm kết. Dùng quaternion slerp cho tư thế. Counter và marker dùng dữ liệu xác định, particle nếu cần dùng PRNG seed 42. Preview có thể chạy timer riêng nhưng frame capture phải dùng timeline tuyệt đối. [AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html) · [PerspectiveCamera](https://threejs.org/docs/pages/PerspectiveCamera.html)
- Đặt FOV từ đầu shot và giữ xuyên move. Camera xoay quanh đối tượng trong orbit, tiến theo quỹ đạo 3D trong dolly. Khi cần bố cục orthographic, cắt có neo sang camera O. Kiểm trục chuẩn trong world trước khi render chữ. Với nấc mượt, tính transform từ pose gốc mỗi lần. Chữ đã hiện từ frame trước khi đổi shot chỉ tồn tại khi timeline yêu cầu.
- Scene dài dùng `InstancedMesh` cho tập điểm, geometry có index và material dùng chung. Dispose scene textures và geometry khi kết thúc lượt. Khung tĩnh có chuyển động nội cảnh có nghĩa như dấu vẽ tiếp, điểm thay vai trò hoặc thẻ dịch tới đúng tick. Mô hình và ray chiếu tự dựng cho phép nhìn parallax thật. Poster lấy từ chính cảnh dựng.

### Kiểm tra bằng Playwright và file xuất

| Phép thử | Điều kiện qua |
|---|---|
| Dữ liệu | Đúng 2.000 rows real, 1.598 train/402 test trên bản đã kiểm tra. Không có `human_*` trong X của AI reward models. Báo cáo cả condition number, GVIF đã điều chỉnh khi cần, 95% bootstrap CI và phạm vi. Dữ liệu 27B thiếu phải dừng nhánh kết quả real. |
| Animatic | Render thử 01-02 và 02-04 trước. Chụp poster, mốc reveal, `cutFrame−1`, `cutFrame`, `cutFrame+1`, cuối mỗi clip. Ở 01-02 người xem thấy vector thứ hai từ đúng gốc. Ở 02-04 thứ tự chỉ đổi sau cue beta qua 0. |
| Browser | Dùng Playwright headless, chờ trang, font, renderer và `window.__SEMINAR_READY__`. Seek theo `renderFrame`. Bắt console error và pageerror, xác nhận đúng canvas 1920×1080 hoặc 1080×1920. Lặp cùng frame theo thứ tự tiến và lùi, so ảnh trong cùng backend. |
| Chữ và đồ thị | Kiểm screenshot ngang, dọc và 360×640. Mọi nhãn có đủ dấu, caption không đè đường zero hoặc giá trị đang đọc. Các series cần so có cùng thang trong một metric. Marker trục X/Y có thể phân biệt bằng vị trí và ký hiệu. |
| Mã hóa | Tạo PNG sequence và mux FFmpeg. H.264, yuv420p, CFR 30, faststart. Audio AAC 48 kHz nếu có. Dùng ffprobe kiểm duration, frame count, SAR, kích thước và track. Dùng contact sheet, flash/loudness check, rồi xem lại có tiếng ở tốc độ thật. Dung lượng phù hợp phát offline trong seminar. |
| PDF | Build từ `seminar_deck.tex` bằng XeLaTeX sau khi xử lý token màu. `pdfinfo` kiểm đủ 15 trang cho deck hiện có. Render ảnh trang 1, 3, 5, 8, 10, 12, 14 và kiểm chú giải ở kích thước chiếu. Mở bằng viewer thực tế để thử link poster tới MP4 đúng trang. |

Tên đích khi triển khai dùng stem clip hiện có với hậu tố `_threejs` cho bản mới, một teaser `teaser_reward_ranking_9x16.mp4` và poster tương ứng. Nếu cập nhật deck, đổi path poster và MP4 đồng thời sau khi bản mới qua kiểm tra. Nếu tách render thành nhiều bước, ưu tiên một look test gồm khoảnh khắc dấu đi qua 0 và một reveal theo median trước khi dựng phần còn lại.

### Look test có thể dựng trước

Dùng shot 01-03 để chốt ánh sáng, góc nhìn và hợp đồng thời gian. Tại frame 300 của clip 01, tâm lưới ở world (0, 0, 0), camera target (0, 0, 0), radius 7, cao độ góc 32°, azimuth 42° đo từ +Z về +X. Dùng vertical FOV 38° và camera up (0, 1, 0). Từ frame 315 đến 465, giữ radius và độ cao, xoay azimuth 42° → 64°, easing smoothstep. Giữ đến frame 539. Frame 540 cắt sang O nhìn thẳng mặt β₁–β₂. Giữ dấu chấm quanh (0,50 W, 0,50 H) qua cut. Chốt thứ tự hiển thị trước khi bật caption. Khi r tăng, đáy RSS phẳng hơn dọc hướng (1, −1). Tâm dấu nằm đúng chỗ đặt nghiệm minh họa trên trục β.

Để thử đúng nhịp median tại 0:07, dựng một ô riêng 12 giây với gizmo ba biểu tượng. Giữ camera O có tâm cố định. Dùng vector path tính theo chiều dài tích lũy, stroke mảnh 2–3 px ở canvas 1080p, tránh chạy đồng thời cả ba path. Biểu tượng một (thẻ dữ liệu) xuất hiện 2,0–2,6 s. Biểu tượng hai (đường điểm) vào ở 4,1–4,8 s. Biểu tượng ba (trục hệ số) bắt đầu ở 7,0 s, thấy rõ vào 7,8 s. Nét mảnh ở chân slide/video dùng highlight một mốc sau khi biểu tượng tương ứng ổn định. Số đo trên là cue sản xuất của project dựa trên quan sát mốc tham chiếu.

### Phạm vi rà nguồn

| Nguồn | Toàn bộ track hình đã qua FFmpeg | Kiểm tra bằng mắt |
|---|---:|---|
| Ricks Clips | 1.955 frame | 60 mẫu `watch`, contact sheets 2 fps toàn clip, các khung theo 15 đoạn `rea-video`, gồm nhóm trước và sau đoạn rail biến dạng. Đối chiếu và nhập lại kết quả xem hình cho cả 15 đoạn. |
| 3Blue1Brown | 96.610 frame | 58 mẫu `watch`, 30 mẫu mở đầu ở 1 fps và dải ảnh cách 30 giây toàn clip. Đối chiếu bản chép lời và phần ghi màn hình của tác giả. |
| median | 70.443 frame | 66 mẫu `watch` và 3 frame ghim 0:07, 0:08, 0:10, thêm dải 2 fps trong 15 giây đầu và dải ảnh cách 15 giây toàn clip. Đối chiếu caption tiếng Việt tự động. |

Phép quét toàn luồng lấy biến đổi hình theo frame. Việc đọc bằng mắt dùng mẫu và contact sheets như bảng trên. Với Shorts, detector của `rea-video` gộp nhiều beat vào cùng một đoạn, nên bảng phân cảnh dùng cả khung hình quanh điểm đổi để chia beat kịch bản. Với demo và median, dùng khung hình đã xem và caption để đặt mốc diễn giải. Các dấu hiệu âm thanh chỉ dựa trên track, caption và điểm ứng viên do công cụ phát hiện. Chưa nghe kiểm từng cue.

Khi làm lượt so sánh chi tiết hơn, giữ thời điểm nguồn theo PTS đã decode. Dùng `ffprobe -count_frames` để kiểm tổng frame. Dùng `scdet` để lấy ứng viên. Với mỗi ứng viên hoặc mốc dựng, mở các frame liền trước/sau ở kích thước nguồn rồi ghi `pts, scene, foreground, camera, graphic layer, caption region, audio cue, evidence`. Gắn cờ phần suy luận như lens, hướng dolly, phần mềm và nguồn âm. So clip project với reference bằng thời lượng hold, tương phản chữ, vị trí chủ thể theo tỷ lệ khung và độ rõ của chuyển động. Không dùng pixel similarity giữa hai nội dung khác nhau.
