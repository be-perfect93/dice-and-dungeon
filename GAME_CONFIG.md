# Dice Dungeon – Boss Chest · Game Config

Tổng hợp cấu hình **đang chạy** của game. Nguồn gốc: khối `const CFG` trong [index.html](index.html) (dòng ~676–741).
Mọi con số RTP bên dưới đo bằng mô phỏng engine thật (lấy thẳng code từ index.html), 20 triệu bet.

Cập nhật: 10/12/2026

---

## 1. Tổng quan

| Mục | Giá trị |
|---|---|
| Chế độ cược | `betMode: 'perRoll'` – mỗi lần ROLL tốn 1 bet, trả thưởng ngay trong lượt đó |
| Chế độ bàn | `mode: 'static'` – bàn cố định 44 ô, hình số 8 dọc (`shape: 'eight'`) |
| Xúc xắc | 1 viên (1–6) |
| Mức cược | 1, 2, 5, 10, 20, 50, 100 |
| Số dư khởi đầu | 1 000 |
| **RTP tổng** | **≈ 96,9 %** (±0,17 %) |

**Công thức trả thưởng mỗi lượt**

```
payout = (vàng nhận trong lượt × multiplier level + tiền Start) × bet  + jackpot
```

- Đi bộ: chỉ nhận vàng của **ô dừng lại**.
- Trượt băng: nhận vàng của **mọi ô vàng trượt qua**.
- Rơi vực trong lượt → lượt đó trả 0.

---

## 2. Bàn chơi (44 ô, theo thứ tự đường đi)

```
layout:
  'S E 0 C 0 B C C J C X0'     ô 0-10   (ô 10 = eo trái)
  '0 0 I3 C B C 0 0 N C X3'    ô 11-21  (ô 21 = mũi trên)
  '0 J C 0 D C E 0 C H X1'     ô 22-32  (ô 32 = eo phải)
  '0 I2 C C J 0 B C 0 C X2'    ô 33-43  (ô 43 = mũi dưới)
```

| Ký hiệu | Loại ô | Số lượng |
|---|---|---|
| S | Start | 1 |
| C | Vàng | 14 |
| 0 | Ô 0x (không thưởng) | 12 |
| E | Đại bàng | 2 |
| N | Tổ đại bàng | 1 |
| B | Quay về Start | 3 |
| J | Nhà tù | 3 |
| I2 / I3 | Băng trượt 2 / 3 ô | 2 |
| D | Dungeon | 1 |
| H | Vực sâu | 1 |
| X0–X3 | Xích Boss | 4 |

**Chi tiết từng ô**

| Ô | Loại | Ô | Loại | Ô | Loại | Ô | Loại |
|---|---|---|---|---|---|---|---|
| 0 | Start | 11 | 0x | 22 | 0x | 33 | 0x |
| 1 | 🦅 Đại bàng → ô 19 | 12 | 0x | 23 | Tù | 34 | Băng 2 |
| 2 | 0x | 13 | Băng 3 | 24 | Vàng 1.373 | 35 | Vàng 1.992 |
| 3 | Vàng 1.05 | 14 | Vàng 1.11 | 25 | 0x | 36 | Vàng 2.304 |
| 4 | 0x | 15 | Quay về | 26 | 🏰 Dungeon | 37 | Tù |
| 5 | Quay về | 16 | Vàng 1.168 | 27 | Vàng 1.532 | 38 | 0x |
| 6 | Vàng 1.051 | 17 | 0x | 28 | 🦅 Đại bàng → ô 19 | 39 | Quay về |
| 7 | Vàng 1.058 | 18 | 0x | 29 | 0x | 40 | Vàng 2.678 |
| 8 | Tù | 19 | Tổ đại bàng | 30 | Vàng 1.737 | 41 | 0x |
| 9 | Vàng 1.075 | 20 | Vàng 1.254 | 31 | Vực sâu | 42 | Vàng 3.12 |
| 10 | Xích X0 (eo trái) | 21 | Xích X3 (mũi trên) | 32 | Xích X1 (eo phải) | 43 | Xích X2 (mũi dưới) |

**Ràng buộc thiết kế bàn** (kiểm bằng script):
- Đại bàng cách ô Quay về ≥ 6 ô. Ngoại lệ có chủ ý: đại bàng ô 1 cách ô Quay về ô 5 chỉ 4 ô.
- Các nhà tù cách nhau ≥ 6 ô.
- Không quá 3 ô 0x liên tiếp.

---

## 3. Giá trị ô vàng

```
perRoll.ramp: { from: 1.05, to: 3.12, pow: 3 }
giá trị ô vàng thứ k (k = 0..13 theo thứ tự đường đi) = from + (to − from) × (k / 13)^3
```

Ô gần Start ít tiền, tăng chậm ở đầu và dồn mạnh về cuối bàn:
`1.05 · 1.051 · 1.058 · 1.075 · 1.11 · 1.168 · 1.254 · 1.373 · 1.532 · 1.737 · 1.992 · 2.304 · 2.678 · 3.12`

| Tham số | Giá trị | Ý nghĩa |
|---|---|---|
| `perRoll.coinScale` | 1 | Hệ số nhân toàn bộ ô vàng |
| `static.coinLapGrowth` | 1.18 | Mỗi lần qua vòng, mọi ô vàng còn trên bàn tăng thêm 18 % |
| `perRoll.bigCoin.chance` | 0 | Ô vàng lớn ngẫu nhiên: **tắt** |

**Độ nhạy:** tăng `ramp.from` thêm 0,1 thì RTP tăng khoảng 3,4 %.

---

## 4. Level (vòng) & Multiplier

Về đúng ô Start là qua 1 vòng, tức lên 1 level. Bước thừa bị bỏ và xúc xắc hiện ★.

```
perRoll.lapMult:  [1, 1.2, 1.5, 1.9, 2.4, 3, 3.8, 4.8, 6, 7.5]
perRoll.lapGrowth: 1.2     (sau level 10: mỗi vòng × 1.2)
startPay: 1                (dừng đúng Start: nhận 1 × bet, không nhân multiplier)
```

Khi qua vòng:
- Boss khè lửa đốt **1 ô 0x** thành Vực sâu (`boardBurn: 1`). Ô bị đốt lấy theo thứ tự cố định:
  `burnOrder: [25, 15, 41, 7, 29, 2, 33, 18, 22, 11, 38, 4, 26, 3, 12]` (bỏ qua ô đã không còn là 0x).
- Mọi ô vàng tăng 18 % (`coinLapGrowth`).

Khi **rơi vực**:
- Lượt đó trả 0.
- Người chơi về Start, multiplier về x1.
- Bàn được khôi phục như ban đầu: các ô bị đốt, giá vàng đã tăng và các xích đã tháo đều trở lại như cũ.

---

## 5. Các ô đặc biệt

| Ô | Cơ chế | Tham số |
|---|---|---|
| 🦅 **Đại bàng** | Đáp vào → bị gắp về tổ (ô 19). Ô 1 chở **bay tới** 18 ô, ô 28 gắp **lùi** 9 ô. Lượt đó không có thưởng. | – |
| 🧊 **Băng** | Trượt thêm 2 hoặc 3 ô (số cố định ghi trên ô), cộng vàng mọi ô vàng trượt qua. Dừng ở ô 0x vẫn giữ tiền trượt. | `ice.slide: [2, 3]` |
| ↩️ **Quay về** | Về Start, không tính là qua vòng. | – |
| ⬜ **Ô 0x** | Đáp vào (đi bộ) → lượt đó trả 0. | – |
| 🕳️ **Vực sâu** | Rơi → mất lượt, reset (xem mục 4). | – |
| 🔒 **Nhà tù** | Bị giam. Mỗi lượt sau vẫn tốn 1 bet: tung ≥ 4 thì ra tù và nhận 1,5 × bet; thấp hơn thì ở lại. | `jail: { winMin: 4, pay: 1.5 }` |
| 🏰 **Dungeon** | Free game (xem mục 6). Lửa Boss không đốt ô này. | `dungeon.tiles` |
| ⛓️ **Xích** | Đáp vào → tháo 1 xích. Đủ 4 xích → Boss thoát → vòng quay Jackpot (xem mục 7). | `chainTotal: 4` |

---

## 6. Dungeon (free game)

```
dungeon.tiles: ['E', 1, 1, 1.2, 1.5, 2, 'E', 1, 1, 1.2, 1.5, 2]   (vòng tròn 12 ô, E = Exit)
```

- Vào Dungeon thì các lượt tiếp theo **miễn phí**. Mỗi lượt nhận giá trị ô × bet, **không** nhân multiplier.
- Đáp ô Exit thì về lại ô Dungeon trên bàn chính.
- Exit cách đều 6 ô, nên mỗi lượt có đúng 1/6 cơ hội ra; trung bình 6 lượt.
- **EV mỗi lần vào = 6,7 × bet.**
- Tần suất vào: khoảng 1 lần mỗi 39 bet.

---

## 7. Jackpot – Vòng quay Boss

```
static.jackpotScale: 7.7      giá trị = x × 7.7 × bet
```

| Level vòng quay | Các ô (mỗi ô trọng số 1, trừ ghi chú) | Lên level kế |
|---|---|---|
| ĐỒNG | 1 · 1.5 · 1 · 2 · NEXT · 1.5 · 1 · NEXT | 2/8 |
| BẠC | 4 · 5 · 6 · NEXT · 4 · 8 · 5 · NEXT | 2/8 |
| VÀNG | 15 · 20 · 30 · 50 · 15 · 25 · 100 (trọng số 0.5) · 20 | – |

| Level vòng quay | Xác suất dừng | EV của vòng quay (× bet) |
|---|---|---|
| ĐỒNG | 75 % | |
| BẠC | 18,75 % | |
| VÀNG | 6,25 % | |
| **Tổng** | | **≈ 29,8 × bet** (x trung bình 3,875 × 7,7) |
| Thắng lớn nhất | | 100 × 7,7 = **770 × bet** |

Trúng Jackpot xong thì bắt đầu ván mới: bàn, level và xích đều reset.

---

## 8. Kết quả RTP (20 triệu bet)

| Thành phần | RTP |
|---|---|
| Maingame | 73,1 % |
| Jackpot | 6,4 % |
| Dungeon | 17,3 % |
| **Tổng** | **96,8 – 97,0 %** (các lần chạy: 96,80 / 96,96 / 97,03) |

Ngoài ra, khoảng 12 % số bet là lượt bị giam trong tù.

**Theo level**

| Level | % số bet | RTP của level | Đóng góp vào RTP tổng |
|---|---|---|---|
| 1 | 60,7 % | 82,8 % | 50,3 % |
| 2 | 28,5 % | 104,3 % | 29,7 % |
| 3 | 9,1 % | 146,2 % | 13,3 % |
| 4 | 1,6 % | 197,7 % | 3,1 % |
| 5 | 0,13 % | 280,3 % | 0,4 % |
| 6+ | < 0,02 % | 346 %+ | ~0 % |

Kiểm tra: Σ P(level) × RTP(level) = RTP tổng.

---

## 9. Tham số còn trong CFG nhưng **không dùng** ở chế độ hiện tại

Đây là di sản từ các chế độ cũ (bàn random, mở rộng bàn, crash). Sửa các tham số này **không ảnh hưởng** game hiện tại:

| Tham số | Thuộc chế độ |
|---|---|
| `coinScale`, `jackpotScale: 10`, `lapMult`, `lapMultGrowth` (cấp ngoài cùng) | Bị `perRoll.*` / `static.*` ghi đè |
| `static.lapMult`, `static.coin` | Bị `perRoll.lapMult` / `perRoll.ramp` ghi đè |
| `static.extraHoles` | Bàn random; layout cố định tự đặt vực (`H`) |
| `crash`, `creep` | Chế độ `perRound` / mở rộng bàn |
| `rings`, `grid`, `maxEmptyRun` | Bàn random / mở rộng |
| `split` | Ô Phân thân (không có trên bàn hiện tại) |
