# Hướng dựng hình 3D cho seminar

## Bốn bản tham chiếu

Đọc storyboard công khai trên toàn thời lượng từ YouTube. Bản *Music* và *World’s Water Crisis* lấy mẫu khoảng 10 giây, *The Truth About fern* khoảng 5 giây, *The Jewel Thieves Who Outsmarted the World* khoảng 10 giây. Mốc trong bảng là **khung hình quan sát**, độ chính xác đến một khoảng lấy mẫu. Luồng MP4 trả HTTP 403 trong môi trường phân tích. Storyboard cho biết hình gì xuất hiện ở vị trí nào. Nó chưa xác định chính xác điểm cắt, quỹ đạo máy, tiêu cự, công cụ dựng, BPM hay tiếng động đồng bộ. Có caption công khai cho hai video fern. Các nhận xét về chất liệu và hướng sáng dựa trên vùng sáng, bóng và bề mặt nhìn thấy được.

| Video | Cấu trúc kể chuyện | Màu và ánh sáng | Cách áp dụng |
|---|---|---|---|
| [Explained · Music, Netflix/Vox](https://www.youtube.com/watch?v=Xb33zXpEgCc) | Mở bằng người dẫn và câu hỏi về khả năng âm nhạc. Chuyển qua người biểu diễn, âm thanh có thể quan sát, hình não và bằng chứng nghiên cứu. Quay lại con người và không gian biểu diễn ở phần cuối. | Phỏng vấn trên nền xám hoặc kệ đĩa, ánh sáng mềm. Đồ họa nền đen dùng cyan làm đường tín hiệu, vàng chanh giữ tiêu điểm. Đỏ tím nằm trong cảnh biểu diễn và các đoạn hình não. | Mở bằng quyết định A/B. Khi giải thích, giữ một trục, thêm đúng một biến số. Đưa paper trở lại ngay khi hình minh họa đã nêu ra câu hỏi mà paper trả lời. |
| [Explained · World’s Water Crisis, Netflix/Vox](https://www.youtube.com/watch?v=C65iqOSCZOY) | Vòi nước là vật đời thường để người xem hiểu ngay vấn đề. Bản đồ, mặt cắt và biểu đồ mở rộng câu chuyện tới hệ thống, rồi trả nó về người dân và nguồn nước. | Vật thật sáng trên nền tự nhiên, đồ họa trên đen than. Tím và vàng đánh dấu nhóm trên bản đồ/biểu đồ. Ảnh hiện trường giữ màu riêng. | Dùng log Colab và hình GPU như vật chứng. Trở lại cùng một số đo trên hai judge, cùng hàng, cùng thang. |
| [The Truth About fern](https://www.youtube.com/watch?v=TlioXObelHU) | Mở bằng montage và câu hỏi về kênh. Dựng lịch sử bằng timeline và nhân vật pixel. Phần sau dùng phòng họp, biểu tượng và vật thể để giải thích con người, quy trình và thời gian. | Nền đen/navy với rim sáng trên người, xanh lục ở trục thời gian. Cảnh bàn làm việc ấm, đồng hồ cát nằm trong ánh sáng teal có vùng sáng giới hạn trên sàn. | Cho bàn đo một mặt đỡ và một mép sáng. Giữ trái/phải khi chuyển từ vật thể sang số. Dùng lượt hiện theo thứ tự đọc, giữ cú cuối để khán giả hiểu. |
| [The Jewel Thieves Who Outsmarted the World · fern](https://www.youtube.com/watch?v=03PJMQ5b2PE) | Mở bằng hình không gian rộng và tư liệu, sau đó đổi sang hồ sơ, bản đồ, chân dung và vật chứng. Bảng tư liệu tái xuất hiện để nối các địa điểm và mốc thời gian. | Ấm ở bàn và cận vật chứng, đen sâu quanh hồ sơ. Ánh viền đỏ của các nhân vật mở đầu nhấn mức căng thẳng. Giấy trắng và dấu vàng tạo một điểm đọc ngay lập tức. | Cắt từ toàn cảnh sang một chi tiết có chức năng. Cận vào con số, đường chân trời vật thể hoặc tài liệu gốc. Giữ nền tối và chữ sáng ở trang minh chứng. |

### Bảng góc quan sát

| Video · mốc | Cỡ cảnh và hướng nhìn | Lớp hình, ánh sáng, màu | Bài học dựng |
|---|---|---|---|
| Music · [~00:09](https://youtu.be/Xb33zXpEgCc?t=9) | Trung, gần ngang mắt, chủ thể lệch tâm nhẹ | Người thật trên nền xám sáng, mặt phủ sáng mềm | Câu hỏi cần người hoặc vật quen thuộc trước định nghĩa |
| Music · [~00:19–00:39](https://youtu.be/Xb33zXpEgCc?t=19) | Đồ họa thẳng mặt, đường đo ngang, sườn đen | Chấm vàng lục xuất hiện theo từng trạng thái trên cùng trục | Khóa thang cho A/B và vị trí số khi đổi trọng số |
| Music · [~00:49–02:18](https://youtu.be/Xb33zXpEgCc?t=49) | Cận kèn, tay, dây đàn xen kích cỡ rộng hơn | Ánh sân khấu đỏ/tím trên vật thật | Đổi cỡ để chỉ cho người xem nơi nhìn, không đổi góc liên tục |
| Music · [~03:57–04:37](https://youtu.be/Xb33zXpEgCc?t=237) | Đồ họa nhìn chính diện | Sóng cyan, chấm vàng trên nền đen | Một mã màu xác định tín hiệu chính |
| Music · [~11:33](https://youtu.be/Xb33zXpEgCc?t=693) / [~15:31](https://youtu.be/Xb33zXpEgCc?t=931) | Hình cấu trúc cận rồi đến trang bài báo | Đỏ trên nền đen, sau đó trang trắng gần như toàn khung | Cắt từ mô hình sang chứng cứ có tên tác giả tại chỗ |
| Water · [~00:09](https://youtu.be/C65iqOSCZOY?t=9) / [~17:23](https://youtu.be/C65iqOSCZOY?t=1043) | Cận cạnh bên vòi nước, nền ngoài nét | Kim loại sáng vừa, cyan ở hình đầu | Dùng lại vật mở cảnh để đóng vòng kể chuyện |
| Water · [~01:18–01:38](https://youtu.be/C65iqOSCZOY?t=78) | Toàn cao xuống đô thị rồi trung cận người nói | Môi trường thật sang ánh sáng cửa sổ | Mở địa lý trước chi tiết, cho khán giả một điểm tựa |
| Water · [~03:16](https://youtu.be/C65iqOSCZOY?t=196) / [~05:14](https://youtu.be/C65iqOSCZOY?t=314) | Bản đồ thẳng và mặt cắt ngang | Tím trên xám than, xanh ngọc trong mặt cắt | Hình giải thích giữ hướng nhìn để người xem so sánh |
| Water · [~06:33–07:32](https://youtu.be/C65iqOSCZOY?t=393) | Cận chai, đĩa, đồ thị chính diện, cận sản phẩm | Nền xám ấm cho vật, nền graphite cho đồ thị | Dùng vật rồi đo, mỗi khung kết luận một việc |
| Water · [~16:43](https://youtu.be/C65iqOSCZOY?t=1003) | Biểu đồ ngang, phẳng | Xám sáng trên nền đen, hình đọc được từ xa | Tách pha góc máy kịch tính và pha trình bày số |
| fern · [~00:09–00:24](https://youtu.be/TlioXObelHU?t=9) | Trục không gian đối xứng, toàn nội thất, hai người toàn thân | Các viền trắng hẹp tách người khỏi nền đen | Chiếu viền có hướng, cho phép đọc hình mà nền vẫn chìm |
| fern · [~00:34–00:54](https://youtu.be/TlioXObelHU?t=34) | Nhân vật pixel và timeline thẳng mặt | Phẳng xanh dịu, navy + xanh lục cho timeline | Cắt sang mặt phẳng thông tin khi người xem cần đọc |
| fern · [~03:13](https://youtu.be/TlioXObelHU?t=193) / [~05:11](https://youtu.be/TlioXObelHU?t=311) | Trung cảnh bàn máy tính, nhìn chéo hoặc đối diện | Gỗ ấm và ánh sáng thực, nội dung trên màn hình | Đưa log thật vào làm một shot đọc độc lập |
| fern · [~08:54–09:24](https://youtu.be/TlioXObelHU?t=534) | Góc cao ngoại cảnh, cận đồng hồ cát, toàn bàn họp | Đồng hồ cát nằm giữa vùng sáng teal, giữ bóng và mặt đỡ | Mặt phẳng đỡ và bóng tiếp xúc khiến mô hình có trọng lượng |
| Jewel Thieves · [~00:09–00:39](https://youtu.be/03PJMQ5b2PE?t=9) | Góc cao và toàn để định vị, xen hình hẹp bị giới hạn bởi kiến trúc | Hình tư liệu bạc, trắng xám, tương phản hình học | Cho thấy bố cục trước khi chuyển cận, giữ chiều đọc |
| Jewel Thieves · [~00:49–01:38](https://youtu.be/03PJMQ5b2PE?t=49) | Nhân vật toàn thân, bàn bằng chứng nhìn từ cao, cận vật và trang nguồn | Đỏ viền, giấy sáng trên đen, một vật được ưu tiên | Mỗi thay đổi ca máy tương ứng với một loại bằng chứng |
| Jewel Thieves · [~09:32](https://youtu.be/03PJMQ5b2PE?t=572) / [~11:11](https://youtu.be/03PJMQ5b2PE?t=671) | Cận đồng hồ thấp, sau đó cận nhìn chéo từ cao | Kim loại vàng nhẹ, nền tối và chi tiết bóng gọn | Cận vật thể có chân, giữ độ sâu và không lạm dụng sáng bóng |
| Jewel Thieves · [~13:29–14:29](https://youtu.be/03PJMQ5b2PE?t=809) / [~20:04–20:24](https://youtu.be/03PJMQ5b2PE?t=1204) | Cận ảnh trên bàn, bảng hồ sơ rộng, rồi tài liệu/chân dung | Nền ấm cho ký ức, đen trắng + dấu vàng cho kết luận | Giữ vị trí nguồn trong khung, đừng thay hồ sơ bằng trang logo |

Caption fern cũng cho thấy sự thay đổi từ mở bài sang lịch sử, quy trình và kết luận. Mô tả của hai video fern ghi tên nhạc từ các thư viện/nhạc sĩ. Không gán cue cho từng khung từ danh sách này. Hai tập Netflix dùng lời dẫn, người được phỏng vấn, hình tư liệu và đồ họa, theo mô tả phát hành và các khung có thể quan sát. Các nhãn “3D”, “tư liệu” và “đồ họa” ở trên mô tả những gì thấy được. Chúng chưa xác nhận phần mềm, phương pháp sinh ảnh hay công đoạn hậu kỳ của từng khung.

Đối chiếu caption với hình ở *The Truth About fern*: khoảng [00:30](https://youtu.be/TlioXObelHU?t=30) người kể giới thiệu mình, người bạn và kênh đầu tiên sát cảnh nhân vật pixel và timeline. Khoảng [08:24](https://youtu.be/TlioXObelHU?t=504), câu chuyện chuyển từ nguồn gốc sang cách sản xuất. Khoảng [09:50](https://youtu.be/TlioXObelHU?t=590) caption nêu khâu fact-check, gần cảnh con người trong phòng họp. Ở *Jewel Thieves*, khoảng [01:33](https://youtu.be/03PJMQ5b2PE?t=93) lời dẫn giới thiệu nguồn *The New Yorker* ngay trước buổi chuyển sang chân dung. Seminar lấy nhịp **câu hỏi → hình giải thích → chứng cứ tại chỗ** từ những lần chuyển này.

Để chuẩn bị bản dựng, `rea-video` đo clip GRPO cũ và người xem rà năm contact sheet của nó. Bộ dò gộp hai nhịp 12 và 21 giây vì cùng biểu đồ. Timeline nguồn vẫn giữ hai nhịp riêng: đổi trọng số và giữ kết quả. Audio classifier gợi ý nhạc, trong khi pipeline cũ chỉ ghép lời dẫn. Vì vậy báo cáo này dùng code để kiểm chứng lời dẫn và storyboard/caption để nói về hình tham chiếu.

## Chỉ đạo bản seminar

- **Sản phẩm.** Một buổi seminar giúp người nghe dự đoán thứ hạng, rồi kiểm tra vì sao trọng số thay đổi.
- **Tính cách.** Tò mò, điềm tĩnh, có sức nặng.
- **Không gian.** Bàn thử vật lý trong phòng tối. Graphite, giấy ngà, kim loại mờ và các vạch đo.
- **Hai khoảnh khắc.** Hai thẻ đáp án đứng trên cùng một bàn. Một viên bi tiến dọc hướng phẳng của mặt sai số.
- **Dấu hiệu nhận diện.** Một vạch đo ở gần mép bàn, và cùng một thứ tự A, B, C khi chuyển sang đồ thị.

### Khung, ánh sáng và chuyển động

Các swatch dưới đây lấy từ pixel storyboard đã nén, gom mỗi kênh RGB theo bước 16. Mỗi cặp đại diện cho khung đã ghi, không suy ra LUT hay màu nguồn của cả phim.

| Khung nguồn | Nền hoặc vùng tối | Vùng màu nổi |
|---|---|---|
| *Music* · ~04:19, đồ họa âm thanh | `#080808`, `#181818` | Xanh tín hiệu `#489898`, vàng lục `#C8E858` |
| *World’s Water Crisis* · ~03:16, biểu đồ bản đồ | `#181818`, `#383838` | Tím `#6828B8` |
| *The Truth About fern* · ~09:09, đồng hồ cát | `#080808`, `#283848` | Teal `#285858`, `#386868` |
| *Jewel Thieves* · ~00:49 và ~09:32 | `#080808`, `#281818` | Đỏ viền `#781818`, hổ phách `#984828` |

Nền graphite gần đen `#08090D`, bệ `#253236`, giấy `#F8F7F2`. Cyan biểu thị A hoặc hướng tham chiếu, hổ phách biểu thị B hoặc hướng đang thử. Giữ C trung tính. Chất liệu mờ có mép vát, phản ứng với ánh sáng trắng ấm từ trên trái, viền xanh dịu từ sau phải và fill thấp. Ghi thông số đèn dưới dạng hệ số riêng của Three.js. Sàn, thẻ và vạch chia có cùng mặt phẳng mốc.

| Góc | Bố cục | Máy ảo | Chuyển động và điểm dừng |
|---|---|---|---|
| Toàn bàn | Bàn và thứ tự A/B/C nằm trọn, mép trước làm thước | FOV dọc 36°, chéo nhẹ, cao ~58° | Máy đứng yên với câu hỏi. Giữ để khán giả kịp chọn. |
| Cận bàn | Mép vát và chữ dễ nhìn, có bóng dưới vật | FOV dọc 36°, chéo bên phải, cao ~30° | Dolly thẳng về tâm vật, giữ cùng tiêu cự và hướng máy. |
| Góc nhìn đo | Đọc thẻ nguồn và hai mốc sát nhập | FOV dọc 36°, cao ~60° | Máy khóa. Chỉ tín hiệu trên các làn đo thay đổi. |
| Toàn mặt sai số | Vai mặt sai số, bi và cạnh lưới | FOV dọc 39°, cao ~42° | Orbit ngắn sau khi người xem thấy mặt đổi hình. Dừng trước cuối shot. |
| Đồ thị và tài liệu | Thẳng mặt, lề đủ rộng để đọc | Canvas 2D, không phối cảnh | Giữ axes. Tăng opacity khi chuyển lớp, giữ điểm so sánh cuối. |
| Dọc 9:16 | Chủ thể ở giữa, câu thoại dưới, ít vật cạnh nhau | Cùng góc, tăng khoảng cách khi cần | Không pan rộng. Dùng thời gian của chính cảnh, có frame mở rõ. |

### Nhịp dựng theo clip

| Timeline | Trình tự và chủ thể | Nhịp hoặc điểm khóa |
|---|---|---|
| 01 · 0/4/10/18/27 s | Toàn bàn với hai cách đặt trọng số → vector phẳng → orbit mặt RSS → vượt 0 → VIF | Vào từ câu hỏi. Bi đi sau khi đáy mặt đủ phẳng, để số VIF giữ hết câu cuối. |
| 02 · 0/5/12/21/26/33 s | Toàn A/B/C → đường huấn luyện đứng yên → trọng số và điểm đổi → thứ hạng → chuẩn hóa → Figure 4 | Giữ thang điểm, chỉ đổi trọng số. Giữ trạng thái B đứng đầu trước khi hiện nguồn gốc. |
| 03 · 0/4/9/15/21/28/37 s | Ảnh hiện trường → module → log → bốn cặp → làn đo → VIF → dấu | Hồ sơ thật cắt thẳng, không bẻ hình. Bốn con trượt chạy trên các làn riêng, dừng trước đoạn số liệu. |
| 04 · 0/8/16/26/34/44 s | Ridge → Lasso/Elastic Net → mây PCA → back-projection → bootstrap → so dấu | Trình bày đổi toạ độ trước khi bóc bớt chiều. Biểu đồ R và dấu luôn đọc được. |
| 05 · 0/4/9/16/23/29 s | Hai thẻ judge → cùng log → khoảng tin cậy → độ phân tán → phương sai → câu kiểm tra | Cùng thang và cùng dữ liệu, giữ giá trị cuối trước câu hỏi. |
| Dọc · 0/4/10/19/27/39/45/51 s | Chọn câu trả lời → điểm cùng dịch → mặt RSS → đổi trọng số → nghĩ lại → log → số đo → việc cần kiểm | Mở trên chủ thể. Giữ phụ đề và tiêu đề khỏi vùng đồ họa; chuyển sang phẳng khi đến số. |

File [timeline.mjs](film/timeline.mjs) giữ mốc, tên cảnh, tiêu đề và caption tiếng Anh, cùng lời dẫn tiếng Việt. File [world.mjs](film/world.mjs) giữ máy, chất liệu và hình học. Web và Beamer dùng hai tờ chấm từ cùng cảnh mở của clip GRPO. Không có dữ liệu nghiên cứu mới được tạo bằng renderer.

### Dùng kỹ thuật từ Remotion, Hyperframes và Figma

- Một timecode chung cho toàn bộ timeline, seek theo frame, kiểm tra cùng frame trước và sau khi seek ngược. Đây là cách làm phù hợp với Studio và render theo composition ở Remotion; đồ họa vẫn được dựng bởi Three.js.
- Cách đọc storyboard của Hyperframes/Figma được áp dụng với các thẻ và trục đo. Các trạng thái của một vật cùng giữ nhận diện, bố cục và mặt phẳng. Evidence thật giữ màu và tỷ lệ gốc, và có link ở nơi nó xuất hiện.
- Map trong tham chiếu là để thiết lập địa lý. Seminar không có biến theo địa lý; dùng camera cao cho địa hình của hệ số và dùng đường trục làm mốc thay vì thêm bản đồ địa lý.
- Chấm bài trên frame mở, giữa mỗi chuyển động, các thời điểm ngay trước/sau cut và frame kết. Kiểm tra vật xuyên vào bệ, vật khác, trục hoặc bề mặt toán học, bóng tách chân, chữ che hình, và giá trị có nhất quán với nguồn R.

Lượt Critique độc lập đã kiểm tra mặt đỡ của thẻ, khoảng hở ray và cảnh chuyển hệ trục. Với bi trên mặt RSS, phép rà 481 mốc chuyển động × lưới 81 × 81 trên hình chiếu của bi phát hiện lưới ba giác có thể cao hơn mặt giải tích. Bản xuất bù 0.0006 đơn vị, giữ khoảng hở tối thiểu 0.00014 trong các mẫu đã kiểm tra. Checklist dùng lại ở [Critique](.agents/critique.md).

### Chỉ dẫn dựng lại

**Bàn đáp án.** Mở ở góc nhìn cao, A bên trái, B giữa, C bên phải. Dùng mặt bàn sâu 4.4 đơn vị, bề rộng 7.5, mép vát 0.06. Thẻ cao 0.24 đơn vị, mặt chữ nằm trên thẻ, đáy cùng cao độ với bệ. Đặt các vạch chia phía trước thẻ. Ánh chính `(-4.1, 7, 3.8)` tạo bóng ngắn trên bệ. Trong cảnh hỏi, để máy đứng. Cắt sang bảng chấm điểm ở lúc người xem đã nhìn hết bộ điểm. Nhãn và màu theo cùng một đáp án từ vật thể sang bảng số.

**Mặt sai số.** Giữ hai tọa độ hệ số và biểu diễn độ cao từ hàm mất mát bậc hai. Mặt bắt đầu gần tròn theo phương ngang, sau đó kéo dài dọc một hướng. Bi dịch cùng đường chéo đáy sau khi người xem đã thấy hình mặt đổi. Đặt tâm bi theo pháp tuyến tại điểm tiếp xúc. Giữ FOV dọc 39° và orbit 14° theo một chiều, sau đó giữ khung cuối. Dừng đủ lâu để người xem phân biệt việc hệ số đổi nhiều và việc sai số đổi ít. Mốc tương quan cuối lấy từ phép phân tích R, cảnh là minh họa hình học.

**Một ấn tượng, nhiều điểm.** Nhìn cao để thấy bốn làn tách biệt. Mặt dưới con trượt ngang với mặt trên làn. Bắt đầu từ trái, nhả lần lượt cách nhau khoảng 0.34 giây trong cảnh 7 giây. Mỗi con giữ một đường riêng; điểm cuối đứng yên trước khi chuyển sang VIF. Dùng lời “could” cho giả thuyết halo. Thẻ kết quả đưa số từ R, không xem chuyển động đồng loạt là bằng chứng nhân quả.

**Tài liệu.** Dùng bản crop đọc được, giữ đúng tỷ lệ gốc, ghi nguồn sát dưới hình. Cut từ bài toán qua sơ đồ khi khán giả đã thấy vấn đề. Dùng video, PDF và HTML từ cùng nguồn ảnh. Giữ lời dẫn tiếng Việt và caption tiếng Anh ngắn theo từng nhịp. Bản seminar dùng lời dẫn có ngắt ở các mốc cắt. Nhạc và hiệu ứng của bốn nguồn tham chiếu chỉ dùng để phân tích.

## Phiên bản hồ sơ chấm điểm

Bản mới dùng các tờ chấm A/B trên nền giấy, chart đường giao nhau vẽ toàn màn và khung tài liệu thật. Màu xanh cobalt giữ cho A, màu gạch giữ cho B. Cảnh lật hạng trở lại đúng hai tờ chấm đã mở đầu, lần này kèm phép đổi điểm. Clip giữ nguyên các bộ điểm, trọng số và dữ liệu R.

| Nhịp GRPO | Dựng hình | Điều cần theo dõi |
|---|---|---|
| 00–05 s | Hai tờ chấm đặt riêng, máy hướng thẳng mặt bàn. | A dẫn ở rubric 2, B dẫn ở rubric 1. |
| 05–12 s | Cut sang một đường huấn luyện nằm giữa khung. | Hai luật trùng trên các dòng có hai điểm bằng nhau. |
| 12–21 s | Hai đường quét từ trái sang phải, cùng trục, giữ mốc giao. | Trọng số thứ nhất đi từ 1 đến 3. Tổng vẫn bằng 2. |
| 21–26 s | Quay lại hồ sơ ban đầu. Đánh dấu B sau một nhịp. | A từ 7 xuống 5. B từ 6 lên 10. |
| 26–36 s | Giữ trục lợi thế ở giữa, cắt sang Figure 4 của DeepSeekMath. | So trong nhóm, rồi đọc sơ đồ gốc với credit sát dưới hình. |

Hồ sơ chấm điểm xuất hiện ở bìa, slide tương tác và video. Phần mô hình giữ không gian 3D màu graphite có bóng tiếp xúc. Các cảnh biểu đồ và tài liệu dùng nền giấy, tiêu đề serif, biểu đồ ở giữa và một dòng giải thích ở chân khung. Thu âm tiếng Việt bằng preset nữ miền Nam Kim Thanh của VieNeu-TTS. Chữ trên slide và video giữ tiếng Anh.
