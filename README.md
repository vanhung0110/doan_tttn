HỆ THỐNG QUẢN LÝ NHÀ HÀNG / QUÁN CAFÉ ĐA DOANH NGHIỆP
SaaS nền tảng — Phiên bản Hệ thống yêu cầu mô tả phiên bản v1.0
________________________________________
1. TỔNG QUAN HỆ THỐNG
1.1 Giới thiệu
Hệ thống Quản lý Nhà hàng / Quán Café Đa Doanh nghiệp là một nền tảng phần mềm dưới dạng SaaS (Phần mềm dưới dạng dịch vụ) được xây dựng để phục vụ đồng thời nhiều doanh nghiệp F&B (Thực phẩm & Đồ uống) trên cùng một tầng kỹ thuật hạ tầng. Hệ thống hoạt động theo mô hình multi-tenant — mỗi doanh nghiệp là một người thuê độc lập, dữ liệu được phân vùng và hoàn toàn hoàn toàn, khi Hệ thống vẫn có khả năng giám sát và quản trị toàn bộ nền tảng từ một giao diện duy nhất.
Hệ thống được phát triển dưới dạng bài hát hai hình thức:
•	Ứng dụng web — đó là cách nó hoạt động, vì vậy bạn hoàn toàn có thể làm được.
•	Mobile App — xây dựng bằng React Native, hỗ trợ cả iOS và Android, nhân viên cài đặt sản phẩm, điểm danh và nhận hoạt động thông báo.
1.2 Điều này có nghĩa là gì?
Các nhà hàng và quán cà phê hiện nay thường gặp phải những điều bất chấp sau:
•	Quy trình thủ công đặt hàng, dễ nhầm lẫn, phụ thuộc hoàn toàn vào nhân viên phục vụ.
•	Không có công cụ theo dõi nào tồn tại trong thời gian thực thi, đường dẫn đến hết hàng không được cảnh báo.
•	Quản lý điểm danh và tính lương thủ công bằng bảng tính, tốn thời gian và sai sót.
•	Thiếu tổng hợp dữ liệu để đưa ra quyết định kinh doanh.
•	Không thể kiểm soát nhân viên có thực sự ở quán khi vận hành hay không.
•	Chủ doanh nghiệp muốn sử dụng phần mềm chuyên nghiệp nhưng không đủ nguồn lực tự phát triển.
1.3 Mục tiêu hệ thống
•	Xây dựng nền tảng nền tảng SaaS đa doanh nghiệp, có thể mở rộng số lượng đối tượng thuê không giới hạn.
•	Số hóa toàn bộ quy trình vận hành: order → bếp → thanh toán → kho → lương.
•	Cung cấp hệ thống QR Order giúp khách hàng tự động gọi món, giảm tải nhân phục vụ.
•	Kiểm soát quyền truy cập thông tin qua WiFi/IP để đảm bảo nhân viên chỉ vận hành tại quán rượu.
•	Cung cấp báo cáo và phân tích dữ liệu theo thời gian thực tế cho doanh nghiệp.
•	Tích hợp nội bộ trò chuyện và thông báo để phân phối hoạt động hợp lý nhanh hơn.
1.4 Phạm vi hệ thống
đối	Mô tả
Nhà hàng	Quản lý bàn, đặt hàng tại bàn, bếp, hóa đơn, kho nguyên liệu
quán cà phê bạn	QR order, menu theo mùa, quản lý ngân hàng, kho thức uống
Mô hình SaaS	Nhiều doanh nghiệp sử dụng nền tảng chung, hoàn toàn dữ liệu
Nền tảng	Ứng dụng web + Ứng dụng di động (React Native, iOS & Android)
________________________________________
2. KIẾN TRÚC PHÂN QUYỀN HỆ THỐNG
2.1 Mô hình phân cấp 5 quyền
Hệ thống áp dụng mô hình RBAC (Kiểm soát truy cập dựa trên vai trò) với 5 cấp quyền được thiết kế theo chiều dọc, mỗi cấp kế thừa một phần quyền từ cấp trên nhưng bị giới hạn trong phạm vi trò chơi của mình:
Cấp 1 — Chủ hệ thống (System Owner)
    └── Cấp 2 — Admin (Chủ doanh nghiệp)
            └── Cấp 3 — Quản lý (Manager)
                    └── Cấp 4 — Nhân viên / User
                    └── Cấp 5 — Bếp (Kitchen)
2.2 Nguyên tắc phân chia dữ liệu đa doanh nghiệp
•	Mỗi doanh nghiệp (người thuê nhà) được cung cấp một cách tenant_idduy nhất khi tạo tài khoản Admin.
•	Toàn bộ dữ liệu nghiệp vụ (nhân viên, đặt hàng, kho, lương, chat) đều được gắn nhãn tenant_idvà tuyệt đối không thể truy vấn chéo giữa các tổ chức.
•	Hệ thống chủ có quyền đọc dữ liệu của tất cả đối tượng thuê nhưng mọi thao tác đọc đều được ghi vào nhật ký kiểm tra.
•	Xác thực JWT: token của mỗi phiên đăng nhập đều được nhúng tenant_idvà role, máy chủ kiểm tra cả hai trường này trước mọi API yêu cầu.
________________________________________
3. QUYỀN CHỦ HỆ THỐNG (CHỦ SỞ HỮU HỆ THỐNG)
Hệ thống chủ sở hữu là tài khoản duy nhất tồn tại ở nền tảng nền tảng, không thuộc bất kỳ doanh nghiệp nào. Đây là tài khoản quản trị toàn bộ hệ thống SaaS.
3.1 Quản lý tài khoản Admin
•	Tạo mới Quản trị viên: nhập họ tên, email, số điện thoại, mật khẩu tạm thời, tên doanh nghiệp, logo doanh nghiệp, ngày bắt đầu dịch vụ, gói dịch vụ đăng ký.
•	Chỉnh sửa thông tin Quản trị viên: cập nhật bất kỳ thông tin nào của tài khoản Quản trị viên hoặc thông tin doanh nghiệp.
•	Đặt lại mật khẩu Quản trị viên: tạo tạm thời mật khẩu, Quản trị viên bắt buộc đổi mật khẩu trong lần đăng nhập tiếp theo.
•	Khóa tài khoản Quản trị viên: dừng quyền truy cập toàn bộ hệ thống của doanh nghiệp (tất cả các tài khoản cũng bị khóa), dữ liệu được giữ nguyên.
•	Xóa tài khoản Quản trị viên: xóa vĩnh viễn toàn bộ dữ liệu của doanh nghiệp, yêu cầu xác nhận 2 bước, không thể hoàn tác.
3.2 Điều này có nghĩa là gì?
•	Xem danh sách doanh nghiệp: bảng tổng hợp bao gồm tên, trạng thái (đang hoạt động / tạm khóa / hết hạn / đã xóa), ngày hết hạn, số ngày còn lại, gói dịch vụ.
•	Gia hạn dịch vụ: chọn doanh nghiệp, chọn số tháng/năm gia hạn, xác nhận — hệ thống tự động cộng thêm thời gian vào ngày hết hạn hiện tại.
•	Cảnh báo sắp hết hạn: hệ thống tự động hiển thị danh sách doanh nghiệp sẽ hết hạn trong 7 ngày và 1 ngày tới. Gửi thông báo Cung cấp email tự động đến Admin của doanh nghiệp đó.
•	Lịch sử thanh toán: ghi lại ngày giới hạn, số tiền, kỳ hạn, người thực hiện, ghi chú. Có thể xuất lịch sử ra Excel.
•	Quản lý trạng thái: khi hết hạn, hệ thống tự động chuyển trạng thái sang "Hết hạn" và chặn đăng nhập toàn bộ tài khoản thuộc doanh nghiệp (trừ Admin vẫn thấy thông báo hạn mức).
3.3 Tùy chỉnh giao diện theo từng doanh nghiệp
•	Cập nhật logo: upload logo riêng cho từng doanh nghiệp, hiển thị trên toàn bộ giao diện của doanh nghiệp (cả web và di động).
•	Cập nhật hình nền / banner: hình nền cho trang đăng nhập và trang QR Order của doanh nghiệp.
•	Màu chủ đạo (màu chính): tùy chỉnh bảng màu giao diện theo hiệu quả kinh doanh.
•	Hiển thị biểu tượng thương hiệu: thay thế mặc định hệ thống tên bằng dấu hiệu thương mại riêng của doanh nghiệp trên mọi màn hình.
•	Xem trước (Preview): Hệ thống có thể xem trước toàn bộ giao diện sau khi tùy chỉnh trước khi lưu.
3.4 Giám sát tổng thể nền tảng
•	Tổng hợp bảng điều khiển: tổng số doanh nghiệp đang hoạt động, tổng doanh thu thu gói SaaS theo tháng, biểu đồ tăng trưởng đối tượng thuê mới theo tháng/năm.
•	Xem dữ liệu nghiệp vụ từng doanh nghiệp: read (read-only) toàn bộ dữ liệu: nhân viên, order, kho, doanh thu, điểm danh. Không thể sửa dữ liệu nghiệp vụ.
•	Gửi hệ thống thông báo: gửi thông báo đưa đến một công cụ Quản trị viên hoặc phát sóng đến tất cả Quản trị viên cùng lúc (thông báo bảo trì, cập nhật tính năng, thời hạn nhanh chóng).
•	Nhật ký kiểm tra toàn hệ thống: ghi lại mọi hoạt động của Chủ hệ thống: ai xem dữ liệu nào, lúc nào, từ IP nào.
________________________________________
4. QUYỀN ADMIN (CHỦ DOANH NGHIỆP)
Admin là vai trò cao nhất trong phạm vi một doanh nghiệp, có toàn quyền cấu hình, vận hành và giám sát mọi hoạt động của nhà hàng / quán cà phê.
4.1 Quản lý nhân vật và tài khoản
4.1.1 Tạo và quản lý tài khoản
•	Tạo mới tài khoản: nhập họ tên, email hoặc số điện thoại (dùng để đăng nhập), mật khẩu tạm thời, vai trò (Quản lý / Nhân viên / Bếp), ngày bắt đầu công việc, ca làm việc mặc định, lương cơ sở, ảnh đại diện (tuỳ chọn).
•	Chỉnh sửa thông tin: cập nhật cập nhật bất kỳ trường thông tin tài khoản nào vào bất kỳ lúc nào.
•	Đặt lại mật khẩu: tạo tạm thời mật khẩu cho nhân viên khi họ quên mật khẩu.
•	Nâng cấp / hạ quyền: thay đổi vai trò của tài khoản (Nhân viên ↔ Quản lý). Không thể tự động nâng cấp hệ thống Chủ sở hữu.
•	Khóa / mở khóa: khóa tài khoản nhân viên không hoạt động tạm thời mà không cần xóa (giữ toàn bộ lịch sử). Open key khi nhân viên quay lại.
•	Xóa tài khoản: xóa tài khoản khi nhân viên nghỉ việc vĩnh viễn. Lịch sử, điểm danh, lương vẫn được lưu lại để đối chiếu.
4.1.2 Mã sử dụng một lần (OTP local)
Đây là đặc tính bảo mật cơ bản của hệ thống, không phụ thuộc vào email hay SMS của bên thứ ba:
•	Tạo thông tin đăng nhập một lần: Quản trị viên tạo mã hóa (6–8 ký tự ngẫu nhiên) để nhân viên mới đăng nhập lần đầu vào thiết bị mới mà không cần có mặt Quản trị viên.
•	Tạo mã tạo tài khoản: Quản trị viên gửi mã cho người dùng mới để tự động tạo tài khoản từ xa (nhân viên nhập mã → hệ thống phân bổ chính xác giữ vai trò đã được cài đặt sẵn trong mã hóa).
•	Bạn cũng có thể đặt lại email của mình, quản trị viên sẽ sẵn sàng gửi cho bạn một tin nhắn .
•	Mã thời gian: mã hóa tự động hủy ngay sau khi được sử dụng một lần hoặc tự động hết hạn sau 15 phút kể từ lúc tạo nếu chưa được sử dụng.
•	Quản lý mã hóa: Quản trị viên xem danh sách mã hóa đã tạo (thời gian tạo, mục tiêu, trạng thái: còn hạn / đã dùng / hết hạn). Có thể hủy mã hóa bất kỳ lúc nào trước khi sử dụng.
4.2 Mã QR là gì?
4.2.1 Hệ thống quản lý bàn
•	Tạo bàn mới: nhập tên bàn (VD: "Bàn 1", "Bàn VIP", "Sân thượng 2"), mô tả vị trí (khu vực trong nhà, ngoài trời, tầng 1, tầng 2...), số chỗ ngồi tối đa.
•	Chỉnh sửa bàn làm việc: đổi tên, thay đổi vị trí, ẩn / hiện bàn làm việc trên mục cài đặt giao diện.
•	Xóa bàn: chỉ được xóa khi không có đơn hàng nào đang mở trên bàn đó.
•	Bộ bàn: chức năng nhiều bàn thành một hàng khi ngồi chung một nhóm lớn.
•	Trạng thái bàn theo thời gian thực: Trống / Đang phục vụ (hiển thị thời gian khách đang ngồi) / Đang thanh toán / Đang làm sạch.
4.2.2 Mã QR
•	Tự động tạo QR: mỗi bàn khi được tạo sẽ có ngay một mã QR duy nhất, cố định gắn với bàn đó.
•	Cố định QR: mã QR không thay đổi trong suốt đời của bàn, có thể ra và định dạng cố định mà không sợ bị lỗi vào thời điểm đó.
•	Làm mới QR (Đặt lại): Quản trị viên có thể chủ động cấp lại mã QR mới cho bất kỳ bàn nào (ví dụ khi QR được sao chép hoặc có nghi ngờ bảo mật). Cập nhật cũ QR đã bị vô hiệu hóa.
•	Xuất QR: tải tệp QR dưới dạng PNG hoặc PDF theo từng bàn hoặc toàn bộ bàn cùng một lúc để thuận tiện cho việc xếp hàng.
•	Xem trước QR: hiển thị mô phỏng QR trên giao diện trước khi vào để kiểm tra.
4.2.3 Món mặc định trên bàn làm việc
•	Quản trị viên cài đặt sẵn danh sách món ăn sẽ tự động hiển thị trong giỏ hàng của mỗi đơn hàng mới tại bàn làm việc. Ví dụ: khăn giấy (1 gói), nước lọc (2 chai), đồ ăn nhẹ khai vị.
•	Mục đích: đảm bảo không bỏ sót các dịch vụ đi kèm, tự động tính tiền các sản phẩm được sử dụng theo mặc định.
•	Khách hàng có thể xóa bất kỳ món đồ nào khỏi giỏ hàng nếu không muốn.
•	Admin có thể bật/tắt tính năng này cho từng bàn độc lập.
•	Mặc định danh sách món ăn có thể khác nhau giữa các bàn (VIP sử dụng bàn món ăn thông thường khác).
4.3 Quản lý kho hàng
4.3.1 Danh mục mặt hàng
•	Tạo mặt hàng mới: nhập tên mặt hàng, đơn vị tính (chai, kg, gói, hộp...), danh mục (Đồ uống / Thực phẩm / Trái cây / Loại khác), hình ảnh minh họa, giá nhập, giá bán, hệ số lợi nhuận giảm (tự động tính), hạn chế cảnh báo tồn tại tối thiểu.
•	Chỉnh sửa sản phẩm: cập nhật bất kỳ thông tin nào.
•	Ẩn / hiện mặt hàng: tạm thời ẩn mặt hàng khỏi menu khách hàng (ví dụ theo mùa) mà không cần xóa.
•	Xóa mặt hàng: chỉ xóa mặt hàng không còn liên kết với đơn hàng đang mở.
4.3.2 Nhập kho
•	Tạo phiếu nhập: chọn mặt hàng, nhập số lượng, lần nhập này (có thể khác giá nhập trước), tên nhà cung cấp, ngày nhập, số hóa đơn (tùy chọn), ghi chú.
•	Lịch sử nhập kho: mỗi lần nhập được lưu thành một giao dịch riêng, có thể tìm kiếm theo ngày, theo mặt hàng, theo nhà cung cấp.
•	Quản lý nhà cung cấp: một mặt hàng có thể có nhiều nhà cung cấp khác nhau, hệ thống mẹo ý nhà cung cấp thường được sử dụng khi nhập.
4.3.3 Giám sát tồn kho
•	Xem tồn tại kho hiện tại: danh sách đầy đủ tất cả mặt hàng đính kèm số lượng tồn tại thực tế, giá trị tồn tại (tính theo giá nhập trung bình), trạng thái.
•	Lọc theo trạng thái: Còn hàng / Gần hết (dưới ngưỡng cảnh báo) / Hết hàng / Hàng dư (tồn quá nhiều so với định mức).
•	Cảnh báo tồn tại kho: khi mặt hàng xuống dưới ngưỡng cài đặt tối thiểu, hệ thống hiển thị cảnh báo trên bảng điều khiển và gửi thông báo cho Quản trị viên đi tới Quản lý.
•	Lịch sử xuất kho: mỗi khi món hàng được đặt hàng và xác nhận, hệ thống tự động trừ khi tồn tại kho tương ứng (nếu Quản trị viên bật tính năng liên kết menu-kho). Xem lịch sử xuất theo ngày/tuần/tháng.
•	Báo cáo tồn tại: xuất báo cáo tổng kho ở một thời điểm bất kỳ ra Excel.
4.4 Thứ tự như thế nào?
4.4.1 Xem và tra cứu order
•	Danh sách đơn hàng: xem toàn bộ đơn hàng trong ngày hiện tại theo thời gian thực hiện.
•	Lọc và tìm kiếm: theo ngày cụ thể, theo khoảng thời gian, theo số bàn, theo nhân viên đặt món ăn, theo tên / số điện thoại khách hàng, theo trạng thái đơn (đang xử lý / hoàn thành / đã hủy bỏ).
•	Chi tiết đơn: xem từng món trong đơn, số lượng, ghi chú, thời gian đặt, thời gian xác nhận, thời gian bếp nhận, thời gian bếp hoàn thành, nhân viên xử lý từng bước.
4.4.2 Có thể đặt hàng
•	Hủy món / ado đơn: Admin có toàn quyền hủy bỏ bất kỳ món đồ hoặc đơn hàng nào ở bất kỳ trạng thái nào, kể cả sau khi bếp đã nhận. All abort menu đều được yêu cầu nhập vào.
•	Chỉnh sửa số lượng sản phẩm: điều chỉnh số lượng một sản phẩm trong đơn bằng ghi chú.
•	Áp dụng giảm giá: giảm giá theo phần trăm hoặc số tiền cụ thể cho từng món đồ hoặc toàn bộ đơn vị.
•	Miễn phí đơn / món: đánh dấu đơn hoặc món đồ có thể miễn phí (dùng cho khách VIP, đổi trả, xử lý kiệt sức).
4.4.3 Cấu hình tài chính
•	Cập nhật VAT: áp dụng thuế VAT cài đặt cho toàn bộ hóa đơn (thường là 8% hoặc 10%). Có thể cài đặt riêng cho từng nhóm hàng.
•	Chi phí phát sinh: Quản trị viên nhập thủ công các chi phí định kỳ (thuê mặt bằng, điện, nước, internet, khấu hao thiết bị) để hệ thống tính thu lợi nhuận.
•	Phí dịch vụ (Service Charge): bạn chọn thêm phí dịch vụ vào hóa đơn (VD: 5% phí dịch vụ).
4.5 Quản lý điểm danh và lương
4.5.1 Giám sát điểm danh
•	Xem điểm danh theo ngày: bảng tổng hợp toàn bộ nhân viên trong ngày: giờ nhận phòng, giờ trả phòng, tổng số giờ ca đó, trạng thái ( Đúng giờ / Đi vắng X phút / Vắng mặt / Đã xin phép nghỉ).
•	Chỉnh sửa điểm danh theo thời gian thực: Quản trị viên có thể trực tiếp chỉnh sửa giờ nhận phòng/trả phòng của bất kỳ nhân viên nào trong ngày hiện tại (VD: nhân viên quên nhấn check-in). Mọi chỉnh sửa đều được ghi nhật ký: ai sửa, lúc nào, giá trị cũ và mới.
•	Xem lịch sử tháng: tổng số ngày làm, tổng số ngày nghỉ (có phép / không được phép), tổng số giờ làm, số lần đi trong tháng.
•	Phê duyệt đơn xin nghỉ từ nhân viên: xem danh sách đơn xin nghỉ đang chờ, phê duyệt hoặc từ chối đính kèm. Sau khi phê duyệt, hệ thống sẽ tự cập nhật lịch điểm danh.
4.5.2 Tính lương
•	Phương thức theo giờ: Lương = Tổng số giờ làm thực tế x Đơn giá/giờ. Hệ thống số được bổ sung: ngoài giờ chính thức x1.5, cuối tuần x1.25 (hoặc x2), ngày lễ x2 (Quản trị viên tùy chỉnh từng hệ số).
•	Phương thức theo ca: Lương = Số ca đã làm x Lương cố định/ca. Ca nghỉ không được phép trừ ca, ca nghỉ được phép giữ nguyên lương theo chính sách.
•	Phụ cấp: cấp chuyên gia cần thiết (đi đủ Quản trị viên định nghĩa từng loại phụ cấp và ứng dụng.
•	Trừ: trừ đi (VD: sau 30 phút trừ
•	Cần có quản trị viên sau đó xác nhận thời gian lương tháng.
•	Lịch sử lương: lưu bảng lương đã từng từng tháng, không được phép chỉnh sửa sau khi đã có thời gian (bảo toàn tính pháp lý).
4.6 Bảo mật và kiểm soát Kiểm soát truy cập
4.6.1 Kiểm soát WiFi / IP
•	Danh sách IP được phép: Quản trị viên nhập một hoặc nhiều IP địa chỉ hoặc phạm vi mạng (ký hiệu CIDR, VD: 192.168.1.0/24) mà nhân viên bắt buộc phải kết nối mới được thực hiện các thao tác nghiệp vụ (xác nhận đơn hàng, check-in, tính hóa đơn).
•	Cập nhật danh sách IP: khi thay đổi mạng nhà hoặc bộ định tuyến, Quản trị viên cập nhật mới IP. Hệ thống cho phép thêm / xóa / tạm thời vô hiệu IP bất kỳ lúc nào.
•	Kiểm tra chế độ của nhân viên: nhân viên có thể chủ động nhấn "Kiểm tra kết nối" để biết họ đang ở mạng đúng hay không trước khi bắt đầu ca.
4.6.2 Quản lý tin cậy thiết bị
•	Ghi nhớ lần đăng nhập thiết bị đầu tiên: lần đăng nhập thành công, hệ thống lưu dấu vân tay của thiết bị (ID thiết bị, tác nhân người dùng, hệ điều hành) vào danh sách thiết bị đáng tin cậy.
•	Xác minh thiết bị mới: khi đăng nhập từ thiết bị chưa từng đăng nhập, hệ thống yêu cầu nhập mã OTP nội bộ do Quản trị viên cấp trước khi được truy cập.
•	Cảnh báo thiết bị lạ: ngay khi đăng nhập thành công từ thiết bị mới hoặc IP không quen thuộc, hệ thống gửi thông báo đẩy và cảnh báo qua email đến Quản trị viên ngay lập tức.
•	Quản lý thiết bị đáng tin cậy: Quản trị viên xem danh sách thiết bị đã đăng nhập vào từng tài khoản (tên thiết bị, hệ điều hành, lần đăng nhập cuối cùng, IP). Có thể thu hồi quyền tin cậy của bất kỳ thiết bị nào, buộc tài khoản đó phải được xác minh lại.
4.6.3 Bảo vệ tài khoản tự động
•	Sau 5 lần nhập sai mật khẩu liên tiếp: khóa tài khoản tạm thời trong 15 phút, ghi nhật ký cảnh báo, gửi thông báo đến Quản trị viên.
•	(Thanh toán quản trị: 15/30/60 phút).
•	Tất cả phiên đăng nhập đều có thời hạn (JWT + Refresh Token), Quản trị viên có thể đăng xuất toàn bộ phiên bản của một tài khoản bất kỳ lúc nào.
4.7 Trò chuyện và thông báo
•	Tạo nhóm trò chuyện: Quản trị viên tạo nhóm với bất kỳ tổ hợp trò chơi nào trong doanh nghiệp.
•	Quản lý nhóm: thêm / xóa thành viên, đổi tên nhóm, xem lịch sử trò chuyện, nâng cao nhóm.
•	Chat trực tiếp (DM): tin nhắn dành riêng cho bất kỳ tài khoản nào trong doanh nghiệp.
•	Gửi thông báo Đưa ra: gửi thông báo đẩy đến một người, một nhóm vai trò (VD: toàn bộ nhân viên ca chiều), hoặc toàn bộ doanh nghiệp.
•	Thông báo có lịch: đặt lịch gửi thông báo trước đó (VD: nhắc ca làm lúc 7h sáng mỗi ngày).
•	Lịch sử thông báo: xem tất cả các thông báo đã gửi, thống kê đã đọc / chưa đọc.
4.8 Báo cáo thu nhập và xuất Excel
•	Doanh thu theo giờ: biết khung giờ nào trong ngày đông khách nhất, phục vụ bố trí ca hợp lý.
•	Doanh thu theo ngày / tuần / tháng / năm: biểu đồ cột và đường, so sánh cùng kỳ.
•	Phân tích món ăn: top 10 món bán chạy nhất theo số lượng và theo doanh thu, món ít gọi nhất (gợi ý loại bỏ menu).
•	Xuất Excel: chi tiết đơn hàng, doanh thu tổng hợp, bảng chấm công (đúng giờ/trống), bảng lương, danh sách khách hàng theo ngày.
•	Xuất PDF: hóa đơn từng bàn, báo cáo tổng hợp tháng.
________________________________________
5. QUYỀN QUẢN LÝ (MANAGER)
Quản lý là cánh tay phải của Admin trong các hoạt động ngày liên tục. Được ủy quyền xử lý các vấn đề thực tế mà không cần Admin can thiệp trực tiếp.
5.1 Hỗ trợ quản lý kho
•	Xem tồn kho: toàn quyền xem tồn tại kho theo thời gian thực, bao gồm cả giá trị tồn tại.
•	Nhập hàng vào kho: tạo phiếu nhập kho, nhập số lượng, giá, nhà cung cấp — có hiệu lực ngay lập tức (không cần quản trị viên duyệt).
•	Đề xuất cập nhật kho: khi muốn thay đổi giá bán, thay đổi giá nhập, thay đổi thông tin mặt hàng — Quản lý tạo đề xuất, hệ thống gửi thông báo đến Quản trị viên để phê duyệt. Chỉ khi quản trị viên duyệt thì thay đổi mới có hiệu lực.
•	Tạo mới mặt hàng: tạo mới mặt hàng và gửi trình duyệt của Quản trị viên trước khi xuất hiện trong hệ thống.
•	Xem lịch sử sử dụng: danh sách đề xuất đã gửi kèm theo trạng thái (đang chờ / đã duyệt / bị từ chối / lý do từ chối).
5.2 Giám sát nhân sự
•	Theo dõi điểm hằng ngày: xem toàn bộ bảng điểm ngày hôm nay: ai đúng giờ, ai đi bao nhiêu phút, ai chưa đăng ký.
•	Phê duyệt đơn xin nghỉ: nhận đơn từ nhân viên, xem lý do, phê duyệt hoặc phê duyệt đính kèm ghi chú. Sau khi xử lý, hệ thống sẽ tự động cập nhật lịch và thông báo lại cho nhân viên.
•	Đề xuất chỉnh sửa chỉnh sửa điểm danh: khi nhân viên xin chỉnh sửa giờ nhận phòng / trả phòng, Quản lý xác thực nhận đề xuất và gửi lên cuối cùng của trình duyệt Quản trị viên.
5.3 Quản lý bàn
•	Update tên bàn / vị trí bàn trong phạm vi được phép của Quản trị viên.
•	Xem trạng thái tất cả bàn theo thời gian thực: trống, đang phục vụ, đang tính tiền.
•	Xác nhận đơn hàng của khách hàng quét QR: kiểm tra bàn, món ăn, số lượng, ghi chú — nhấn xác nhận để gửi xuống Bếp.
Ràng buộc bảo mật: Quản lý đơn hàng được xác định chỉ khi thiết bị đang kết nối đúng WiFi/IP do cài đặt Quản trị viên. Nếu thao tác từ mạng bên ngoài, hệ thống sẽ từ chối và hiển thị cảnh báo.
5.4 Trò chuyện và liên lạc
•	Xem toàn bộ thông báo từ Admin theo thời gian thực.
•	Gửi tin nhắn trực tiếp (DM) đến Quản trị viên bất cứ lúc nào.
•	Tạo nhóm chat giữa Quản lý và Nhân viên (trong ca mình phụ trách).
•	Mời Quản trị viên vào nhóm — Quản trị viên nhận thông báo và tự động quyết định chấp nhận hoặc từ chối lời mời.
________________________________________
6. QUYỀN NHÂN VIÊN / NGƯỜI DÙNG
Nhân viên là vai trò dịch vụ trực tiếp — tiếp nhận đơn hàng, điểm danh, hỗ trợ xử lý đơn hàng. Đây là tài khoản đông lạnh nhất trong hệ thống.
6.1 Cách kết nối với WiFi/IP
•	Trong mạng lưới: toàn bộ chức năng vận hành được mở khóa — đặt món ăn, xác nhận đơn hàng, tính hóa đơn, nhận phòng.
•	Ngoài mạng quán: hệ thống hiển thị thông báo nổi bật "HÃY ĐẾN QUÁN" và chỉ cho phép xem thông tin cá nhân (lịch sử làm việc, thu nhập ước tính, thông báo). Toàn bộ hoạt động nghiệp vụ bị vô hiệu hóa.
•	Mục tiêu: đảm bảo nhân viên không thể thao túng thứ tự hệ thống hoặc điểm danh từ xa.
6.2 Xử lý đơn hàng tại bàn
6.2.1 Tiếp nhận đơn hàng từ QR
•	Khi khách quét QR và gửi đơn, nhân viên nhận được thông báo đẩy ngay lập tức trên thiết bị.
•	Giao diện hiển thị đầy đủ: số bàn, tên khách hàng, số điện thoại, danh sách món ăn với số lượng và ghi chú từng món.
•	Nhân viên kiểm tra thực tế (còn đủ món không, ghi chú có khả năng không) rồi nhấn "Xác nhận" — đơn ngay lập tức được đưa xuống màn hình Bếp.
•	Nếu có vấn đề: hãy nhấn "Từ chối" công cụ đính kèm — khách hàng nhận thông báo ngay lập tức để đặt lại hoặc liên hệ nhân viên.
6.2.2 Đặt món thủ công (đặt hàng trực tiếp tại bàn)
•	Chọn bàn từ danh sách bàn trống hoặc đang phục vụ.
•	Duyệt menu theo danh mục hoặc tìm kiếm theo tên.
•	Thêm món ăn vào giỏ hàng: chọn số lượng, nhập ghi chú cụ thể cho từng món ăn (ít đá, không đường, không hành động, dịch ứng...).
•	Xem lại toàn bộ đơn trước khi xác nhận gửi xuống Bếp.
•	Đơn vị đã được gửi ngay trên màn hình Bếp và được hiển thị trên trang theo dõi của bàn làm việc.
6.2.3 vòng món
•	Trong vòng 2 phút kể từ lúc gửi đơn: nhân viên có thể tự động hủy bất kỳ món đồ nào không cần xin phép. Hệ thống gửi thông báo hủy bỏ tương ứng với Bếp.
•	Sau 2 phút: nhân viên mất quyền ade — chỉ Quản lý hoặc Quản trị viên mới có thể in được. Nhân viên cần nhắn tin trong nội bộ cuộc trò chuyện để hỗ trợ.
6.2.4 Tính hóa đơn và thanh toán
•	Chọn bàn → xem hóa đơn đầy đủ: tất cả món hàng, số lượng, đơn giá, thành tiền, VAT, phí dịch vụ (nếu có), tổng cần thanh toán.
•	Áp dụng mã giảm giá (nếu có) hoặc giảm giá thủ công (phải có quyền từ Quản trị viên).
•	Xác nhận khách hàng đã thanh toán → đóng bàn → trạng thái bàn chuyển sang “Đang làm sạch”.
•	In hóa đơn (kết nối máy in) hoặc hiển thị hóa đơn QR để khách hàng xem trên điện thoại.
6.3 Điểm danh
•	Check-in: press nút bắt đầu ca. Hệ thống ghi lại thời gian chính xác đến từng giây, IP địa chỉ của thiết bị và GPS tùy chọn (nếu bật). Vì vậy bạn không cần phải lo lắng về nó.
•	Trả phòng: vui lòng trả phòng. Hệ thống tính tổng số giờ đó.
•	Xin nghỉ: điền ngày, buổi, lý do → gửi lên Quản lý trình duyệt → nhận thông báo kết quả phê duyệt.
6.4 Xem thông tin cá nhân
•	Lịch sử công việc: xem từng ca, từng ngày, từng tháng với đầy đủ số liệu.
•	Thu nhập ước tính tháng hiện tại: tính theo số giờ đã làm x đơn giá/giờ (cập nhật theo thời gian thực).
•	Thâm nhập: số ngày / tháng / năm kể từ ngày bắt đầu làm việc.
•	Thông báo: xem lịch sử toàn bộ thông báo từ Quản trị viên và Quản lý, phân loại đã đọc / chưa đọc.
________________________________________
7. QUYỀN BẾP (NHÀ BẾP)
Tài khoản Bếp được thiết kế tối giản, chỉ tập trung vào một nhiệm vụ duy nhất: nhận và xử lý đơn giản nhanh nhất có trà. Giao diện được ưu tiên tối đa cho kích thước lớn nhất của màn hình máy tính bảng tại nhà bếp.
7.1 Tiếp nhận đơn
•	Nguyên tắc cốt lõi: Bếp KHÔNG bao giờ nhận đơn trực tiếp từ khách hàng. Đơn vị chỉ xuất hiện trên màn hình Bếp sau khi đã được Nhân viên hoặc Quản lý XÁC NHẬN.
•	Thông báo mới: âm thanh chuông + chuông (nếu là máy tính bảng) + nhấp nháy hiệu ứng khi có đơn mới đến.
•	Hiển thị menu: số bàn (to, nổi bật), tên khách, thời gian đặt, danh sách sản phẩm đính kèm số lượng và ghi chú đặc biệt (in đậm các ghi chú dị ứng hoặc không ăn được).
•	Sắp xếp đơn: theo thứ tự thời gian xác nhận (FIFO — vào trước ra trước). Hiển thị rõ đơn nào đang chờ lâu nhất (có bộ đếm thời gian chờ).
7.2 Xử lý đơn và món
•	Đánh dấu "Đang làm": khi bắt đầu biến một món ăn, nhấn để chuyển trạng thái món ăn đó. Nhân viên đã nhận được bản cập nhật này.
•	Đánh dấu “Xong”: khi sản phẩm đã sẵn sàng để mang ra. Nhân viên nhận thông báo đẩy để lấy và phục vụ khách hàng.
•	Hoàn thành toàn bộ đơn vị: khi tất cả món ăn trong đơn đều được đánh dấu "Xong", đơn tự động chuyển sang trạng thái hoàn thành.
•	Lọc theo bàn: Bếp có thể chọn chỉ xem đơn của một công cụ khi cần tập trung.
7.3 Hủy sản phẩm (có giới hạn thời gian)
•	Trong vòng 2 phút kể từ khi nhận đơn: Bếp có thể yêu từng món (VD: nguyên liệu vừa hết). Khi abort, hệ thống ngay lập tức gửi thông báo đến nhân viên / quản lý đã xác thực đơn đó để đáp ứng thời gian thông báo cho khách hàng.
•	Sau 2 phút: Bếp không còn quyền được xử lý chỉ Quản lý hoặc Quản trị viên mới được xử lý. Bếp cần sử dụng nội bộ trò chuyện để liên lạc.
7.4 In phiếu bếp (Vé bếp)
•	Khi đơn được xác nhận và gửi xuống Bếp, hệ thống tự động trong phiếu ra máy nhiệt tại bếp (nếu được cấu hình).
•	Nội dung phiếu: số bàn, tên khách hàng, thời gian xác nhận, danh sách món ăn + số lượng + ghi chú đặc biệt.
•	Hỗ trợ bỏ phiếu lại nếu máy gặp sự cố.
•	Hỗ trợ nhiều máy trong bếp (VD: bếp nóng / tinh chất / thanh tinh dầu) với quy tắc phân loại món tự động.
________________________________________
8. CHỨC NĂNG QR ĐẶT HÀNG CHO KHÁCH HÀNG
Đây là tính năng quan trọng nhất về trải nghiệm của người dùng cuối cùng. Toàn bộ hoạt động của luồng này không cần phải cài đặt ứng dụng, không cần tài khoản.
8.1 Luồng trải nghiệm khách hàng
Bước 1 — Quét QR và bảng nhận dạng
•	Điều này có nghĩa là máy ảnh vẫn đang được sử dụng.
•	Trình duyệt tự động mở trang Web App (Progressive Web App) — không cần cài đặt ứng dụng.
•	Trang hiển thị: logo nhà hàng / quán, tên thương hiệu, số bàn hiện tại nổi bật .
•	Hợp lệ QR mã xác thực hệ thống (kiểm tra QR chưa được kích hoạt, chưa được thay đổi). Nếu QR không hợp lệ hoặc đã được thay đổi mới: hiển thị thông báo hướng dẫn lỗi cho nhân viên khách hàng.
Bước 2 — Import thông tin khách hàng
•	Khách hàng nhập Tên (bắt buộc) và Số điện thoại (bắt buộc).
•	Hệ thống KHÔNG yêu cầu điện thoại xác thực OTP — khách hàng tự động nhập.
•	Mục đích thu thập: Gắn thông tin khách hàng vào lịch sử để Quản trị viên nghiên cứu số điện thoại, xây dựng cơ sở dữ liệu khách hàng, phân tích tần số và cơ sở thích.
•	Nếu số điện thoại đã từng đến: hệ thống có thể gợi ý tên (Quản trị viên bật/tắt tính năng nhận dạng khách hàng).
Bước 3 — Chọn món
•	Menu đầy đủ với hình ảnh, tên món, mô tả ngắn, giá bán, nhãn trạng thái (Còn hàng / Tạm hết / Đặc biệt hôm nay).
•	Bộ lọc theo danh mục: Đồ uống nóng / Đồ uống lạnh / Đồ ăn / Tráng miệng / Combo...
•	Thanh tìm kiếm item theo tên.
•	Thêm món vào giỏ: chọn số lượng, ghi chú riêng từng món (ít đường, nhiều đá, không hành động...).
•	Mặc định món ăn của bàn (do Quản trị viên cài đặt) tự động hiển thị trong giỏ hàng với số lượng mặc định — khách hàng có thể xóa nếu không cần thiết.
•	Cố định giỏ hàng ở màn hình cuối cùng: luôn hiển thị tổng số mặt hàng và tổng tiền tạm thời, cho phép khách kiểm tra nhanh chóng mà không cần phải cuộn trang.
Bước 4 — Xem lại và gửi đơn
•	Trang tổng hợp đơn: toàn bộ sản phẩm, số lượng, ghi chú, tổng tiền ước tính, ghi chú toàn đơn (nếu có).
•	Bấm "Đặt món" → đơn được gửi đến hệ thống.
Bước 5 — Theo dõi trạng thái
•	Trang xác thực hiển thị theo thời gian thực: 
o	"Đơn vị của bạn đang chờ xác nhận..." (đang chờ nhân viên duyệt)
o	“Đơn vị của bạn đã được xác nhận — bếp đang chuẩn bị!” (sau khi nhân viên duyệt)
o	“Món [tên món] đã có sẵn!” (sau khi đánh dấu xong từng món)
•	Khách hàng có thể bổ sung thêm món mới: tạo đơn vị bổ sung gắn vào cùng bàn và thông tin khách hàng.
•	Khách xem hóa đơn tạm thời bất cứ lúc nào trong bữa ăn.
8.2 Quản lý lịch sử khách hàng
•	Quản trị viên nghiên cứu lịch sử theo số điện thoại: toàn bộ lần thăm, bàn ngồi, giờ đến, món đã gọi, tổng chi tiêu mỗi lần.
•	Phân tích khách hàng: khách Thỏ nhiều lần nhất, khách chi nhiều nhất, món ăn yêu thích theo nhóm khách hàng.
•	Nền tảng để phát triển chương trình thiết kế thân thiện với khách hàng trong tương lai.
________________________________________
9. HỆ THỐNG QUY TRÌNH XỬ LÝ ORDER — TOÀN CẢNH
9.1 Chuẩn luồng sơ đồ (QR Order)
[Khách quét QR]
      ↓
[Nhập họ tên + SĐT]
      ↓
[Chọn món → Gửi đơn]
      ↓
[Nhân viên + Quản lý nhận push notification ĐỒNG THỜI]
      ↓
[Nhân viên hoặc Quản lý kiểm tra → XÁC NHẬN hoặc TỪ CHỐI]
      ↓ (Xác nhận)             ↓ (Từ chối)
[Đơn xuất hiện trên màn       [Khách nhận thông báo
  hình Bếp ngay lập tức]        lý do từ chối]
      ↓
[Bếp chế biến → Đánh dấu "Đang làm" → Đánh dấu "Xong"]
      ↓
[Nhân viên nhận thông báo → Mang món ra bàn]
      ↓
[Khách dùng bữa — có thể thêm đơn bổ sung]
      ↓
[Nhân viên tính bill → Khách thanh toán → Đóng bàn]
9.2 Bạn nghĩ gì về phân cấp thời gian của tôi
Thời gian	bốn viên	quản lý	Quản	Quản trị viên
Trong 2 phút đầu	✅ Được tiếp	✅ Được tiếp	✅ Được tiếp	✅ Toàn quyền
Sau 2 phút	❌ Không được	✅ Được tiếp	❌ Không được	✅ Toàn quyền
Mọi hành động đều hủy bỏ nhật ký ghi: ai hủy bỏ, thời điểm, lý do, thông báo đến bên liên quan.
________________________________________
10. QUẢN LÝ ĐIỂM VÀ VÀO LƯƠNG
10.1 System point
•	Đăng ký: nhân viên nhấn nút trên ứng dụng khi bắt đầu ca. Hệ thống ghi: chính xác thời gian, thiết bị IP, tùy chọn GPS. Ngay lập tức so sánh với giờ bắt đầu ca để tính trạng thái (đúng giờ / ngâm X phút).
•	Check-out: user press end of ca. Hệ thống tính toán tổng thời gian làm việc.
•	Cập nhật hệ thống và
•	Điểm danh động cuối cùng của ca: nếu nhân viên không trả phòng trong vòng 30 phút sau khi kết thúc ca dự kiến, hệ thống sẽ gửi lời nhắc. Nếu sau 1 giờ vẫn chưa thanh toán, hệ thống sẽ tự động thanh toán theo giờ ca và đánh dấu “Chờ xác nhận”.
•	Theo dõi: Tín hiệu xác định (Cài đặt quản trị viên, VD: tính toán mới > 5 phút). Báo cáo số lần trong tháng, tổng số giờ.
•	Nghỉ phép: nhân viên gửi đơn (ngày, buổi sáng/chiều/ngày, lý do) → Quản lý trình duyệt → hệ thống cập nhật lịch và không được phép.
10.2 Phương pháp tính lương
Phương thức 1 — Theo giờ thực tế:
•	Lương = Tổng giờ làm x Đơn giá/giờ cơ bản
•	Thêm ngoài giờ: x 1.5 (Admin chỉnh hệ số)
•	Đây rồi: x 1.25 hoặc x 2 (Admin edit)
•	Lễ ngày lễ quốc gia: x 2 (Admin edit)
Phương thức 2 — Theo ca cố định:
•	Lương = Số ca đã làm x Lương cố định/ca
•	Nghỉ không được phép: trừ ca
•	Có phép: không được trừ (hoặc trừ theo tỷ lệ — Cài đặt quản trị viên)
Phụ cấp (cộng thêm):
•	Phụ cấp chuyên cần: đi đủ X ngày/tháng → thưởng thêm Y đồng
•	Phụ cấp niên học: theo năm làm việc (Admin định nghĩa bảng phụ cấp)
•	Phụ cấp ăn ca, đi lại, điện thoại (nếu có)
Số trừ:
•	Trừ đi: mỗi lần cuối (vượt ngưỡng cài đặt) trừ X đồng / hoặc tính theo số phút sau
•	Tóm tắt vi phạm: Admin nhập thủ công kèm theo lý do
Lương:
•	Admin xem bảng lương chi tiết từng người trước khi thời gian
•	Có thể điều chỉnh thủ công từng dòng (có ghi chú)
•	Sau khi quản trị viên xác nhận thời gian: lịch sử lương được khóa, không được phép sửa
10.3 Xuất báo cáo nhân vật
•	Bảng chấm công tháng: tên nhân viên, ngày làm việc, giờ nhận/trả phòng, tổng giờ, trạng thái từng ngày — xuất Excel.
•	Báo cáo đúng giờ / đi sau: tên, số lần sau, tổng số phút sau, tình trạng kỷ luật — xuất Excel.
•	Bảng lương: tên, tổng giờ, lương cơ bản, cấp phụ, khấu trừ, lương thực nhận — xuất Excel và PDF.
________________________________________
11. BIẾT CÁO DOANH THU VÀ PHÂN TÍCH
11.1 Bảng điều khiển tổng quan
•	Doanh thu hôm nay (cập nhật theo thời gian thực) so sánh với hôm qua và trung bình 7 ngày.
•	Số đơn hàng đã hoàn thành / đang xử lý / đã hủy bỏ trong ngày.
•	Số bàn đang hoạt động.
•	Top 5 sản phẩm bán chạy nhất trong ngày.
•	Cảnh báo tồn tại kho (mặt hàng gần hết/hết hàng).
11.2 Báo cáo theo chiều thời gian
•	Theo giờ: biểu đồ cột doanh thu từng khung giờ trong ngày (6:00 –7 : 00 , 7:00 –8 : 00 ...) → biết giờ cao điểm để bố trí nhân sự.
•	Theo ngày: doanh thu từng ngày trong tuần / tháng so sánh kỳ trước.
•	Theo tuần: tổng doanh thu và số thứ tự mỗi tuần trong tháng.
•	Theo tháng: biểu đồ doanh thu 12 tháng, so sánh năm nay / năm dự kiến.
•	Tùy chọn thời gian: Quản trị viên chọn ngày bắt đầu và kết thúc bất kỳ lúc nào.
11.3 Phân tích sản phẩm
•	Top 10 món hàng bán chạy nhất (theo số lượng và theo doanh thu) — có biểu đồ cột.
•	Các món ít được gọi trong 30 ngày qua — mẹo nhẹ cân loại bỏ hoặc làm mới.
•	Phân tích doanh thu theo danh mục (đồ ăn vs. thức ăn vs. tráng miệng).
•	Thời điểm bán chạy nhất của từng món (sáng / chiều / chiều / tối).
11.4 Phân tích tài chính
•	Doanh thu tổng: tổng tiền thu từ khách trong kỳ.
•	Nguyên liệu chi phí: kho xuất hàng tổng giá trị (nếu bật menu-kho liên kết).
•	Chi phí nhân lực: tổng lương đã có trong một thời gian.
•	Chi phí phát hiện: tổng hợp các công cụ nhập của quản trị viên.
•	Lợi nhuận cấp bách = Doanh thu cấp − Chi phí nguyên liệu.
•	Lợi nhuận ròng = Lợi nhuận nhuận − Chi phí nhân lực − Chi phí phát sinh.
________________________________________
12. CHAT NỘI BỘ VÀ HỆ THỐNG THÔNG BÁO
12.1 Nội dung trò chuyện
•	Chat 1-1 (Direct Message): gửi tin nhắn riêng giữa bất kỳ người dùng nào trong cùng doanh nghiệp.
•	Nhóm trò chuyện: tạo nhóm với nhiều thành viên, đặt tên nhóm, quản lý thành viên.
•	Gửi file: đính kèm ảnh, PDF, Excel trong cuộc trò chuyện.
•	Tìm kiếm: tìm kiếm tin nhắn theo từ khóa trong toàn bộ lịch sử trò chuyện hoặc trong cuộc trò chuyện cụ thể.
•	Đánh dấu quan trọng: ghim tin nhắn quan trọng để đào tạo nhanh hơn.
•	Tin nhắn trạng thái: biểu tượng "đã gửi / đã nhận / đã xem".
•	Thoát quy tắc tạo nhóm: Admin tạo nhóm với mọi vai trò. Quản lý tạo nhóm với Nhân viên (mời Admin cần phê duyệt). Nhân viên không tự tạo nhóm.
12.2 Thông báo Đẩy (Thông báo đẩy)
Sự kiện tự động kích hoạt thông báo đưa ra:
Sự kiện	Người
Khách hàng gửi đơn hàng mới qua QR	Nhân viên + Quản lý
Đơn hàng được xác nhận	Quản
Bếp gia súc	Nhân viên / Quản lý xác định đơn
Món ăn đã sẵn sàng (be next done)	Nhân viên phụ trợ bàn
Nhân viên đi muộn	Bảo lý + Quản trị
xin nghỉ mới	quản lý
Tạm kho bên cạnh	Quản trị viên + Quản lý
Đăng nhập thiết bị không rõ	Quản trị viên
hết hạn dịch vụ	Quản trị viên (nhận từ hệ thống Chủ)
Tinch trò chuyện mới	Người chọn tin
________________________________________
13.BẢO MẬT HỆ THỐNG — PHÂN TẦNG
Cấp 1 — Xác thực (Xác thực)
•	Đăng nhập bằng email / số điện thoại + mật khẩu.
•	JWT Access Token (thời hạn ngắn: 15 phút) + Refresh Token (thời hạn dài: 7 ngày).
•	Tùy chọn bật 2FA của quản trị viên (xác thực 2 yếu tố) cho tài khoản Quản trị viên và Quản lý.
•	Khóa tài khoản sau sai lần đăng nhập 5 lần.
•	Đăng tự động sau thời gian không hoạt động (cài đặt theo doanh nghiệp).
Cấp 2 — Kiểm soát mạng (Kiểm soát mạng)
•	Danh sách trắng IP / dải CIDR do quản trị viên cài đặt.
•	Mọi yêu cầu API cho thao tac nghiệp vụ (xác nhận đơn hàng, check-in, tính bill) đều được kiểm tra IP của người gọi.
•	Máy chủ trả về lỗi 403 với thông báo "Truy cập từ bên ngoài mạng được phép" nếu IP không hợp lệ.
Tầng 3 — Quản lý thiết bị (Quản lý thiết bị)
•	Dấu vân tay thiết bị: khi đăng nhập thành công lần đầu, lưu dấu vân tay thiết bị.
•	Thiết bị mới: yêu cầu nội bộ OTP.
•	Cảnh báo thời gian thực khi phát hiện không rõ thiết bị.
•	Quản trị viên quản lý danh sách thiết bị tin cậy và thu hồi quyền bất kỳ lúc nào.
Tầng 4 — Phân quyền nghiệp vụ (Ủy quyền)
•	Mọi API điểm cuối đều được bảo vệ bởi quá trình kiểm tra phần mềm trung gian rolevà tenant_idtừ JWT.
•	Không có điểm cuối nào của đối tượng thuê có thể truy cập dữ liệu của đối tượng thuê khác.
•	Frontend cũng ẩn/hiện tại thành phần UI theo quyền, nhưng backend là lớp kiểm tra chính yếu.
Cấp 5 — Kiểm tra nhật ký và ghi chép (Audit Trail)
•	Ghi log mọi động quan trọng: đăng nhập, đăng nhập, tạo/sửa/xóa dữ liệu, hủy đơn hàng, chỉnh sửa điểm danh, thời gian lương.
•	Mỗi nhật ký ghi bao gồm: ai thực hiện, thời gian, IP, hành động, dữ liệu trước và sau.
•	Quản trị viên xem nhật ký kiểm tra trong 90 ngày gần nhất. Xem toàn bộ hệ thống chủ.
________________________________________
14. YÊU CẦU KỸ THUẬT
14.1 Xuất đề công nghệ
Tầng	Công nghệ
Giao diện người dùng web	Next.js (React), TailwindCSS, React Query, Zustand
Ứng dụng di động	React Native (Expo), React Navigation, Expo Notifications
Phần phụ trợ	Node.js (NestJS) với Python (FastAPI)
Sở hữu dữ liệu	PostgreSQL (chính thức), Redis (bộ nhớ đệm & phiên)
Lưu trữ tệp	Tương thích với S3 (AWS S3 / MinIO / Cloudflare R2)
Thông báo thúc đẩy	Firebase Cloud Messaging (FCM)
Tệp xuất	ExcelJS (.xlsx), Puppeteer / PDFKit (.pdf)
Mã QR	qrcode.js (tạo QR), html5-qrcode (tạo QR)
WebSocket	Socket.IO (trò chuyện thời gian thực, cập nhật trạng thái)
khai	Docker + Docker Compose, hoặc VPS đám mây (AWS / GCP)
14.2 Yêu cầu hiệu năng
•	API thời gian phản hồi thông thường: < 300ms.
•	Điều này có nghĩa là thông báo đẩy chỉ hiển thị trong vòng < 3 ngày.
•	Hỗ trợ đồng thời tối thiểu 500 kết nối WebSocket (trò chuyện + thông báo thời gian thực).
•	Bản sao lưu tập tin này có hiệu lực trong 24 ngày.
•	Tỷ lệ thời gian hoạt động: 99,5% / lần.
________________________________________
15. LỘ TRÌNH TRIỂN KHAI (ROADMAP)
Giai đoạn 1 — Core (Tháng 1–3)
Mục tiêu: hệ thống được hoạt động với cơ sở đơn hàng luồng.
•	Xác thực, phân quyền RBAC, multi-tenancy.
•	Quản lý bàn làm việc, tạo QR, thứ tự giao diện của client.
•	Luồng order: QR → Nhân viên xác nhận → Bếp nhận.
•	Quản lý menu và kho cơ sở.
•	Điểm danh check-in/check-out.
•	Cơ sở bảng điều khiển quản trị giao diện.
Giai đoạn 2 — Hành Quân (Tháng 3–5)
Mục tiêu: đầy đủ vận hành, bảo mật hoàn chỉnh.
•	Nếu bạn có WiFi/IP, bạn có thể sử dụng nó.
•	Chat nội bộ (1-1 và nhóm) + đầy đủ thông báo đẩy.
•	Báo cáo thu nhập và xuất Excel.
•	Tính lương tự động theo giờ và theo ca.
•	Lương phê duyệt (kho, điểm danh, đơn xin nghỉ).
Giai đoạn 3 — Nâng cao (Tháng 5–7)
Mục tiêu: nâng cao phân tích, trải nghiệm hoàn thiện.
•	Phân tích nâng cao dữ liệu: biểu đồ, xu hướng, so sánh bất kỳ.
•	Lịch sử khách hàng (Cơ sở CRM theo số điện thoại).
•	In phiếu bếp tự động (kết nối máy nhiệt).
•	Tùy chỉnh giao diện White-label theo từng doanh nghiệp.
•	Dashboard Chủ hệ thống với thống kê số liệu SaaS.
Giai đoạn 4 — Thang đo (Tháng 7 trở đi)
Mục tiêu: mở rộng hệ sinh thái.
•	API open (Open API) cho phép tích hợp thứ ba (kế toán, CRM, giao hàng).
•	Program client body device, voucher, code giảm giá.
•	Chế độ ngoại tuyến cho Mobile App (đồng bộ khi có mạng lại).
•	Hỗ trợ đa ngôn ngữ (Tiếng Việt, Tiếng Anh, Tiếng Hoa).
________________________________________
PHỤ LỤC — THUẬT NGỮ
ngữ pháp	Giải thích
SaaS	Software as a Service — Phần mềm dưới dạng dịch vụ, thu phí định kỳ
Người thuê nhà	Một doanh nghiệp sử dụng nền tảng — hoàn toàn phân vùng dữ liệu
RBAC	Kiểm soát truy cập dựa trên vai trò — Phân quyền dựa trên vai trò
OTP nội bộ	Mã một lần được quản trị viên tạo, không phụ thuộc vào bên ngoài SMS/email
Mã QR	Mã vạch 2 chiều để khách quét và truy cập thứ tự giao diện
WiFi/IP	Kiểm soát quyền truy cập dựa trên nội bộ mạng IP địa chỉ
Nhật ký kiểm toán	Nhật ký kiểm tra — Ghi lại mọi hành động quan trọng để truy vết
FIFO	Vào trước ra trước — Đơn vào trước xử lý trước (hàng chờ bếp)
JWT	JSON Web Token — Token xác thực mã hóa
FCM	Firebase Cloud Messaging — Thông báo đẩy dịch vụ của Google
PWA	Progressive Web App — Web App hoạt động như ứng dụng di động
CIDR	Ký hiệu phạm vi địa chỉ IP (VD: 192.168.1.0/24)
Thực phẩm và đồ uống	Thực phẩm và Đồ uống — Ngành thực phẩm, nhà hàng & đồ uống
________________________________________
TRANG WEB GIỚI THIỆU HỆ THỐNG (LANDING PAGE)

16.1 Tổng quan và mục đích
Trang web giới thiệu (Landing Page) là bộ mặt công khai của nền tảng SaaS, đóng vai trò là kênh tiếp thị và thu hút khách hàng tiềm năng. Đây là trang web tĩnh (static website), không yêu cầu đăng nhập để xem, được tối ưu tốc độ tải trang và hiển thị trên mọi thiết bị (responsive design).
Mục tiêu chính của trang:

Trình bày tổng quan nghiệp vụ và các tính năng nổi bật của hệ thống một cách trực quan, dễ hiểu.
Thu hút và chuyển đổi khách hàng tiềm năng (doanh nghiệp F&B) thành người đăng ký dùng thử hoặc mua dịch vụ.
Xây dựng sự tin tưởng thương hiệu thông qua giao diện chuyên nghiệp, hình ảnh minh họa sống động và mô tả giá trị thực tế của hệ thống.

16.2 Cấu trúc nội dung trang
16.2.1 Phần Hero — Lời chào và giới thiệu chính

Tiêu đề lớn nổi bật: tên hệ thống và slogan ngắn gọn thể hiện giá trị cốt lõi (VD: "Quản lý nhà hàng — quán cà phê toàn diện, chuyên nghiệp, không giới hạn quy mô").
Mô tả ngắn (2–3 câu): giới thiệu đây là nền tảng SaaS đa doanh nghiệp dành riêng cho ngành F&B Việt Nam.
Nút CTA chính (Call-to-Action): "Đăng ký dùng thử ngay" hoặc "Tìm hiểu thêm" — cuộn xuống hoặc mở form đăng ký.
Hình ảnh / video minh họa giao diện thực tế của hệ thống (dashboard, màn hình bếp, QR order).

16.2.2 Phần tính năng nổi bật
Trình bày các nhóm tính năng chính bằng hình ảnh minh họa kết hợp mô tả ngắn, thể hiện sự tiện lợi và hiệu quả thực tế:

QR Order — Khách tự gọi món, giảm tải nhân viên phục vụ.
Quản lý bàn theo thời gian thực — Nắm bắt trạng thái từng bàn ngay trên màn hình.
Kiểm soát kho hàng tự động — Cảnh báo hết hàng, liên kết trực tiếp với menu.
Điểm danh & tính lương tự động — Loại bỏ bảng tính thủ công, chính xác đến từng giây.
Báo cáo doanh thu trực quan — Biểu đồ theo giờ / ngày / tháng, xuất Excel/PDF dễ dàng.
Bảo mật đa tầng — Kiểm soát theo WiFi/IP, không cho phép thao tác từ xa ngoài quán.

16.2.3 Phần hình ảnh quảng bá

Bộ ảnh hoặc slideshow minh họa không gian quán cà phê / nhà hàng kết hợp giao diện hệ thống đang hoạt động.
Caption mô tả ngắn gọn bên dưới mỗi ảnh, nhấn mạnh sự tiện dụng trong vận hành thực tế (VD: "Nhân viên xác nhận đơn chỉ trong 1 chạm", "Bếp nhận món ngay lập tức, không cần giấy tờ").
Tối ưu hình ảnh để tải nhanh, hiển thị đẹp trên cả mobile và desktop.

16.2.4 Phần đăng ký dịch vụ — "Bạn muốn đăng ký?"
Đây là phần thu hút và chuyển đổi khách hàng tiềm năng — được thiết kế nổi bật, dễ tìm và dễ thao tác.
Kích hoạt form:

Nút "Bạn muốn đăng ký?" hoặc "Đăng ký dùng thử miễn phí" được đặt cố định ở cuối trang và xuất hiện thêm tại vị trí nổi bật ở giữa trang.
Khi người dùng nhấn vào, hệ thống hiển thị form đăng ký dưới dạng popup modal hoặc chuyển sang trang đăng ký riêng.

Lời chào mở đầu form:
"Xin chào Quý khách! Cảm ơn đã quan tâm đến dịch vụ của chúng tôi.
Vui lòng điền thông tin bên dưới để chúng tôi có thể liên hệ tư vấn và hỗ trợ bạn nhanh nhất."
Các trường thông tin trong form đăng ký:

Số điện thoại doanh nghiệp (bắt buộc): dùng để liên hệ tư vấn và xác minh.
Email doanh nghiệp (bắt buộc): dùng để gửi thông tin tài khoản và tài liệu hướng dẫn sau khi được duyệt.
Ngành của bạn (bắt buộc — dropdown lựa chọn):

Quán nước / Đồ uống (chuyên bán thức uống: trà sữa, cà phê, nước ép...)
Quán ăn / Nhà hàng (chuyên phục vụ món ăn)
F&B tổng hợp (phục vụ cả đồ ăn và đồ uống)


Tên doanh nghiệp / quán (tùy chọn): hỗ trợ Admin hệ thống cá nhân hóa khi tiếp nhận.
Ghi chú / câu hỏi (tùy chọn): khách hàng có thể mô tả thêm nhu cầu hoặc câu hỏi cụ thể.

Hành động sau khi gửi form:

Hệ thống hiển thị thông báo: "Thông tin của bạn đã được ghi nhận. Chúng tôi sẽ liên hệ trong vòng 24 giờ làm việc."
Dữ liệu form được lưu vào hệ thống quản trị dưới nhóm "Khách hàng tiềm năng — Chưa đăng ký dịch vụ" để Chủ hệ thống theo dõi và xử lý.



QUẢN LÝ KHÁCH HÀNG TIỀM NĂNG VÀ QUY TRÌNH DUYỆT DỊCH VỤ

17.1 Phân loại khách hàng trong hệ thống quản trị
Sau khi doanh nghiệp điền form đăng ký trên Landing Page, Chủ hệ thống (System Owner) sẽ quản lý toàn bộ vòng đời của khách hàng qua hai nhóm trạng thái:
Nhóm 1 — Khách hàng đã đăng ký, chưa sử dụng dịch vụ (Pending):

Là các doanh nghiệp đã điền form đăng ký trên Landing Page nhưng chưa hoàn tất thanh toán và chưa được cấp tài khoản Admin.
Chủ hệ thống xem danh sách này để ưu tiên liên hệ tư vấn, chốt hợp đồng.
Thông tin hiển thị: tên/SĐT/email doanh nghiệp, ngành nghề, thời điểm đăng ký, trạng thái xử lý (Chưa liên hệ / Đang tư vấn / Chờ thanh toán).

Nhóm 2 — Khách hàng đã thanh toán, chờ duyệt kích hoạt (Awaiting Approval):

Là các doanh nghiệp đã hoàn tất thanh toán gói dịch vụ và đang chờ Chủ hệ thống xác nhận, kích hoạt tài khoản.
Chủ hệ thống kiểm tra thông tin thanh toán, xác minh giao dịch và thực hiện duyệt kích hoạt.

17.2 Quy trình duyệt và kích hoạt dịch vụ
Bước 1 — Tiếp nhận đăng ký:

Khách hàng điền form trên Landing Page → dữ liệu được lưu tự động vào danh sách "Khách hàng tiềm năng" trên bảng điều khiển của Chủ hệ thống.
Hệ thống gửi thông báo đến Chủ hệ thống khi có đăng ký mới.

Bước 2 — Liên hệ và tư vấn:

Chủ hệ thống (hoặc bộ phận kinh doanh) liên hệ khách hàng qua SĐT/email đã đăng ký để tư vấn gói dịch vụ phù hợp với quy mô và ngành nghề.
Cập nhật trạng thái xử lý trong hệ thống theo tiến trình làm việc.

Bước 3 — Khách hàng thanh toán:

Sau khi đồng ý gói dịch vụ, khách hàng thực hiện thanh toán (chuyển khoản, tiền mặt hoặc cổng thanh toán online — tùy cấu hình).
Hệ thống ghi nhận giao dịch, chuyển khách hàng sang nhóm "Chờ duyệt kích hoạt".
Chủ hệ thống nhận thông báo thanh toán mới cần xác nhận.

Bước 4 — Chủ hệ thống xác nhận và duyệt kích hoạt:

Trên bảng điều khiển, Chủ hệ thống xem chi tiết đơn đăng ký: thông tin doanh nghiệp, gói dịch vụ, số tiền đã thanh toán, ngày thanh toán.
Kiểm tra và xác minh giao dịch.
Nhấn "Duyệt kích hoạt" — hệ thống tự động:

Tạo tài khoản Admin cho doanh nghiệp với tenant_id độc lập.
Gửi email chào mừng kèm thông tin đăng nhập tạm thời và hướng dẫn bắt đầu sử dụng.
Cập nhật trạng thái khách hàng sang "Đang hoạt động".
Ghi nhận ngày bắt đầu dịch vụ và ngày hết hạn theo gói đã đăng ký.


Nếu cần từ chối hoặc yêu cầu bổ sung thông tin: Chủ hệ thống nhập ghi chú lý do và gửi thông báo đến khách hàng.

17.3 Bảng điều khiển quản lý khách hàng (dành cho Chủ hệ thống)

Tab "Đăng ký mới": danh sách khách hàng đã điền form, chưa thanh toán — sắp xếp theo thời gian đăng ký mới nhất.
Tab "Chờ duyệt": danh sách khách hàng đã thanh toán, chờ kích hoạt — ưu tiên xử lý nhanh để đảm bảo trải nghiệm khách hàng.
Tab "Đang hoạt động": toàn bộ doanh nghiệp đang sử dụng dịch vụ (tích hợp với mục 3.2 — Quản lý dịch vụ và hạn sử dụng).
Bộ lọc và tìm kiếm: theo tên doanh nghiệp, SĐT, ngành, trạng thái, ngày đăng ký.
Xuất danh sách: xuất toàn bộ dữ liệu khách hàng ra Excel để theo dõi và báo cáo kinh doanh.

17.4 Thông báo tự động trong quy trình
Sự kiện	Người nhận thông báo
Có đăng ký mới từ Landing Page	Chủ hệ thống
Khách hàng hoàn tất thanh toán	Chủ hệ thống
Chủ hệ thống duyệt kích hoạt thành công	Khách hàng (email chào mừng + thông tin đăng nhập)
Chủ hệ thống từ chối / yêu cầu bổ sung	Khách hàng (email kèm lý do và hướng dẫn)
Tài khoản sắp hết hạn (7 ngày và 1 ngày)	Khách hàng (Admin doanh nghiệp) + Chủ hệ thống


CẬP NHẬT LỘ TRÌNH TRIỂN KHAI — BỔ SUNG LANDING PAGE & ONBOARDING

Bổ sung vào Giai đoạn 1 — Core (Tháng 1–3):

Xây dựng Landing Page tĩnh: thiết kế giao diện, tích hợp form đăng ký, kết nối API lưu dữ liệu vào hệ thống quản trị.
Xây dựng module quản lý khách hàng tiềm năng trên bảng điều khiển Chủ hệ thống.
Luồng duyệt kích hoạt và tự động tạo tài khoản Admin sau khi Chủ hệ thống phê duyệt.
Hệ thống email tự động: gửi thông báo đăng ký mới, xác nhận thanh toán, email chào mừng kích hoạt tài khoản

________________________________________
18. TÍNH NĂNG AI CHATBOT HỖ TRỢ PHỤC VỤ (AI ASSISTANT)

18.1 Tổng quan tính năng
Trợ lý ảo AI (AI Chatbot) là một tính năng đột phá được tích hợp trực tiếp trên trang gọi món qua mã QR (QR Order Page) dành cho khách hàng. Tính năng này giúp tối ưu hóa trải nghiệm khách hàng bằng cách tư vấn chọn món ăn, đồ uống, giải đáp thắc mắc về thực đơn một cách tự động, thông minh và nhanh chóng.

18.2 Chi tiết luồng xử lý và nghiệp vụ
- Phân quyền theo Gói dịch vụ: Tính năng AI Chatbot chỉ hoạt động đối với các doanh nghiệp (Tenant) đăng ký gói dịch vụ ENTERPRISE. Hệ thống tự động ẩn Widget Chatbot đối với các gói dịch vụ thấp hơn (BASIC, PRO).
- Tích hợp mô hình Gemini: Backend tích hợp trực tiếp với API Google Gemini (sử dụng model \`gemini-1.5-flash\` qua REST API kết nối bảo mật) nhằm bảo vệ khóa bí mật API (API Key) tránh bị rò rỉ dưới client.
- Hệ thống nhắc nhở (Prompt Engineering): AI được định cấu hình bằng prompt hệ thống, nhận diện đúng tên doanh nghiệp (Tenant Name) để đóng vai trò là một trợ lý ảo phục vụ thông minh, thân thiện, trả lời ngắn gọn và lịch sự.
- Tương tác thời gian thực: Client gửi câu hỏi tới endpoint \`/api/v1/ai/chat/:tenantId\` và nhận câu trả lời dạng text, tự động hiển thị hiệu ứng "AI đang gõ..." (loading state) để tăng trải nghiệm người dùng.

18.3 Cấu hình hệ thống (Configuration)
Khóa API Key của Gemini được cấu hình bảo mật trong file \`.env\` của backend:
\`GEMINI_API_KEY="AIzaSyCuDCrKB3N8EVtkffJyLh4GTFWEdKJt-1Q"\`
Khi không có API Key, hệ thống tự động trả về phản hồi thông báo bảo trì, tránh làm gián đoạn trải nghiệm của khách hàng.

________________________________________
Tài liệu này là nền tảng để bắt đầu thiết kế hệ thống kiến trúc, phân chia công việc cho nhóm phát triển và làm cơ sở thảo luận với các bên liên quan. Mọi yêu cầu thay đổi cần được cập nhật vào tài liệu này trước khi phát triển.


