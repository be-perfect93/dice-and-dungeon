# Dice Dungeon – Boss Chest: Game Rules

Chế độ hiện tại: `betMode: 'perRoll'` (1 lượt xoay = 1 bet = 1 lần payout). RTP mục tiêu ≈ 96%.

## 1. Cách chơi cơ bản
- Bàn cố định 11×11 (40 ô). Người chơi bắt đầu ở ô Start (ô 0).
- Mỗi lần **ROLL** tốn 1 bet, tung **1 xúc xắc** và đi đúng số ô đó theo chiều vòng.
- Mỗi ô coin đi qua/dừng sẽ cộng vào `rollGold` của lượt đó.
- **Payout của lượt = tổng coin nhặt được × multiplier theo vòng × bet**, trả ngay sau mỗi lượt.
- Qua ô Start là hoàn thành 1 vòng (lap): multiplier tăng, bàn được tạo lại, coin tăng giá theo vòng.

## 2. Multiplier theo vòng
| Vòng | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9+ |
|---|---|---|---|---|---|---|---|---|---|---|
| x | 1 | 1.2 | 1.5 | 1.9 | 2.4 | 3 | 3.8 | 4.8 | 6 | 7.5 (sau đó ×1.2 mỗi vòng) |

## 3. Chết và reset
- Rơi vào **Vực sâu (hole)** hoặc bị **lửa Boss** thiêu: lượt đó payout = 0, nhân vật quay về ô Start, multiplier về x1, xích đã tháo bị hoàn lại. Bản đồ giữ nguyên bố cục (ô bị lửa phá và giá coin tăng được khôi phục).
- Lửa Boss **không bao giờ** giết ở ô Start.
- Mỗi bàn có **5 Vực sâu** (4 + 1 thêm).

## 4. Các loại ô
| Ô | Hiệu ứng |
|---|---|
| Coin | Cộng vàng. Giá trị **tăng dần theo vị trí** từ Start (không còn ngẫu nhiên, không còn coin lớn) |
| Ô 0x (Empty) | Không chết, đứng yên tại chỗ, nhưng lượt đó payout = 0. Không bao giờ có quá 4 ô 0x liên tiếp |
| Hole (Vực sâu) | Chết, mất payout lượt đó, reset |
| Magnet | Hút coin |
| Băng trơn (Ice) | Trượt thêm 1–3 ô |
| Cổng dịch chuyển (Portal) | 2 cổng ở hai phía đối diện, bước vào cổng này ra cổng kia. Không bị lửa đốt |
| Chain (ô 9/19/29/39) | Ô xích, phá đủ 4 xích để hạ Boss |
| Start (ô 0) | Điểm xuất phát, an toàn |
| Broken | Ô vỡ sau khi bị phá |

## 5. Chiến thắng
- Phá đủ **4 chain** là hạ Boss: quay **Wheel jackpot**, nhận thưởng rồi reset về vòng 0 với bàn mới.

## 6. Giao diện
- HUD: multiplier hiện tại, số vòng, số chain, thắng lượt cuối, tổng thắng.
- Lịch sử ~10 round gần nhất (thanh `histBar`, bấm để xem chi tiết).
- Boss thỉnh thoảng nói bubble: "help me" / "release me, I will award you".

## 7. Ghi chú RTP
- Bàn 11×11, 5 Vực sâu, 15 ô 0x, 9 ô coin, 1 xúc xắc, `ramp 1 → 3.2`: RTP ≈ 95.5–96% (jackpot đóng góp ≈ 1.6%).
- Multiplier ô coin ở vòng 1 (x1): tăng dần đều theo thứ tự trên đường đi, ô coin sau luôn lớn hơn ô coin trước: x1 → x3.2 (9 ô, mỗi ô +x0.275). Không có lượt thắng nào dưới 1x. Ô 0x không hiện nhãn.
- Mỗi lượt: ~15% chết, ~33% lượt có thưởng (đều ≥ 1x), trung bình ~6 lượt giữa 2 lần chết.
- Mỗi lần qua vòng, Boss phá thêm 2 ô thành Vực sâu (cộng dồn); khi chết bản đồ được khôi phục.
- EV mỗi lượt phụ thuộc vòng hiện tại (vòng 1 ≈ 91%, vòng 2 ≈ 112%); 96% là trung bình trên cả chuỗi chơi liên tục.
- Có sẵn chế độ `perRound` (1 bet/run, cash-out, crash point `rtp 0.96`) nhưng đang tắt.


## 8. Nút Reset
- Nút ⟲ (góc phải trên) bắt đầu lại game: bản đồ mới 11×11, multiplier x1. Số dư và lịch sử được giữ.
