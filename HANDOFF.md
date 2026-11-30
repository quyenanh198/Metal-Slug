# Handoff — Metal Slug 3 Mission 1 (arcade, chơi local)

Cập nhật: 2026-11-20. Bản làm lại Mission 1 của Metal Slug 3 theo kiểu arcade, chạy trên trình duyệt, chỉ chơi local
(không thương mại; art thuộc SNK).

## 1. Trạng thái hiện tại

Chơi được trọn Mission 1 từ đầu đến cuối:

| Phần | Trạng thái |
| :--- | :--- |
| Màn hình | 304×224, phóng to theo bội số nguyên, giữ nét pixel. Logic 60 Hz cố định. |
| Marco | Chân và thân trên là hai sprite riêng: chạy, nhảy, ngồi, bắn ngang/lên, dao, lựu đạn, chết, thắng. |
| Luật | Trúng 1 phát là chết, 2 mạng, TIME 60, CONTINUE, GAME OVER. Đạn không xuyên; súng lục vô hạn. |
| Vũ khí | P (súng lục), H, R, S lấy từ POW; hết đạn thì quay về P. Tự chuyển sang dao khi đứng sát địch. 10 lựu đạn. |
| Lính Rebel | Đứng / tán gẫu → giật mình → lao vào chém hoặc ném lựu đạn cán dài. Có hai kiểu chết (bị bắn, bị chém). |
| Cua | Chowmein Conga (6 máu) ở bãi biển và xác tàu: bò tới Marco, vung càng tạo lốc cát (trúng là chết), chết tan chảy. Súng lục trừ 1, dao/shotgun trừ 3, lựu đạn/rocket trừ 4. |
| Cua lớn | Ohumein Conga (40 máu, hộp va chạm lớn) chặn cuối bãi biển (lock x 940): đi vào từ phải, vung càng vươn khoảng 100 px khi Marco ở gần, phun 3 bong bóng rơi quanh chỗ Marco đứng (vỡ là chết), chết lún xuống cát, 3000 điểm. |
| Xe SV-001 | Đậu ở cuối bãi biển (để leo qua xác tàu); chạm vào để lên xe. Thân xe nghiêng theo dốc (2 mức lên, 2 mức xuống), bấm xuống để ngồi thấp (súng vulcan hạ theo), có hoạt ảnh trúng đòn, khi nổ thì cụm súng vulcan văng ra. Thân xe luôn quay phải (lùi khi đi trái). Súng vulcan xoay dần theo hướng ngắm và bắn liên thanh; nút lựu đạn bắn đạn pháo (dùng số BOMB). Xe có 3 máu (thanh SV trên HUD): đòn trúng trừ máu xe; hết máu thì xe nổ và Marco văng ra. Xuống + nhảy để ra khỏi xe. Xe không theo lên phà ở trận boss. |
| Vỏ đạn | Súng H, súng vulcan của xe và pháo của Huge Hermit (vỏ to gấp đôi) văng vỏ đạn đồng: lộn vòng, nảy một lần, nằm yên rồi nhấp nháy biến mất; rơi xuống biển thì chìm. Chỉ là hình ảnh, không ảnh hưởng luật. Sprite lấy từ mục "UNUSED SFX" cuối sheet Metal Slug. |
| POW | Cởi trói → đi tới → đưa vật phẩm → chào → chạy đi. |
| Màn chơi | Bãi biển → xác tàu → cầu đầm lầy → rừng. Camera chỉ tiến lên, dừng ở đợt địch rồi hiện biển "GO!". |
| Chữ trên màn hình | Màn tiêu đề ghép từ logo gốc (METAL SLUG, số 3 trong móng vuốt). "MISSION 1 START!", "MISSION 1 COMPLETE!", "GAME OVER", "CONTINUE?" dùng font lớn gốc, hiện từng chữ. Số đếm CONTINUE màu bạc gốc. Biển "GO!" có mũi tên chuyển động. |
| Boss | Huge Hermit trên biển hoàng hôn, Marco đứng trên phà Slug Transport Ferry. Giai đoạn 1 cầu lửa, giai đoạn 2 (còn nửa máu) bung pháo lớn, phà bị phá dần tới khi còn thùng SV-001. Boss lội nước có tia nước dưới chân, bốc khói khi còn dưới nửa máu, tấn công dồn dập dần khi yếu (dưới 1/4 máu bắn 2 phát pháo). Đạn rơi xuống biển tạo cột nước, không nổ. Hạ boss là MISSION COMPLETE. |
| Test | 32 test (`npm test`), có bot bất tử chơi hết màn và hạ boss. |

## 2. Chạy và kiểm tra

```bash
npm install
npm run dev      # http://localhost:5174 ; thêm #debug để có window.__ms3 = { game, assets, step }
npm test         # node --test tests/*.test.js
npm run build
npm run atlas    # build lại public/assets/ms3/ từ art-source/ (cần khi sửa tools/ms3-manifest.mjs)
```

Kiểm tra bằng mắt: chạy `npm run atlas`, rồi xem `tools/out/montage.png` (mỗi hoạt ảnh một hàng).
Để tìm toạ độ trên sheet: `node tools/sheet.mjs preview "<sheet>" x y w h scale out.png [--gap N]`.

## 3. Kiến trúc

```
src/arcade/game.js    luật chơi, không đụng DOM: createGame / startGame / step(g, input). Phase: title, playing,
                      continue, gameover, complete. Boss: enterArena, stepBoss, hitBoss (BOSS_HP = 160).
src/arcade/level.js   PIECES (3 đoạn nền + đường mặt đất), SCRIPT (địch/POW/item/lock theo camX), ARENA (sân boss
                      tại x = 5400, mặt sàn phà), groundAt(x).
src/arcade/render.js  drawMission / drawArena / drawActors / drawHud; hiệu ứng tối dần khi chuyển cảnh.
src/arcade/assets.js  nạp atlas, drawFrame / drawAnim / drawText (font điểm).
src/arcade/input.js   bàn phím, chuột, gamepad; "tap latch" giữ lại các lần nhấn ngắn hơn 1 khung hình.
src/arcade/audio.js   âm thanh tổng hợp bằng WebAudio, map theo tên sự kiện (g.events).
src/main.js           canvas, scale, vòng lặp bước cố định.
tools/                pipeline cắt sprite: sheet.mjs (dò khung), ms3-manifest.mjs (danh sách hoạt ảnh),
                      build-atlas.mjs (xếp atlas + montage).
art-source/Metal Slug 3/   138 sheet gốc (nguồn; không phục vụ trực tiếp cho game).
```

Luồng một màn chơi: `SCRIPT` tạo địch khi camera tới `at`. Gặp `lock` thì camera dừng tới khi hết địch.
Lock `final` → chuyển cảnh (`g.transition`) → `enterArena` → boss → `complete`.

## 4. Những điều cần biết trước khi sửa

- **Xuống dòng:** các file trong `src/` và `tests/` dùng CRLF. Khi thay chuỗi bằng script, chuẩn hoá về `\n` rồi ghi lại CRLF.
- **Hướng sprite:** Rebel và POW quay mặt sang trái, nên vẽ lật khi `facing > 0`. Huge Hermit quay sang phải.
- **Sheet gốc:**
  - Mỗi hàng sprite có một dòng chữ nhãn ngay phía trên. `region` phải bắt đầu dưới dòng nhãn đó.
  - Sheet Mission 1 có nền hồng `[248,0,248]`, phải khai báo `bg` rõ ràng.
- **Nền:** sheet gốc vẽ thiếu phần sát đáy ở bãi biển và xác tàu; `fillBelow: [x0, x1, fromY]` lấp chỗ trống dưới mặt đất bằng vân phía trên. `water` trên một piece (level.js) vẽ nước phía sau (dưới cầu). Tranh nền xa được kéo dài dòng cuối xuống đáy màn hình khi camera lên cao; dải biển chuyển động chỉ vẽ 640 px đầu và mờ dần (phần cuối của nó là bóng tối không khớp tranh nền).
- **Manifest:** `cellBg` lấy màu nền theo từng ô; `extraBg` bỏ thêm màu nền khác (vd. trắng); `flood` chỉ xoá nền nối với mép khung (giữ phần sáng cùng màu bên trong); `trimX` cắt cột trống hai bên. `sortX` giữ thứ tự khung từ trái sang phải. `pick` chọn khung con. `out` xuất ra layer PNG riêng cho nền lớn.
- **Neo khung:** mặc định neo ở đáy-giữa (chân). Dùng `anchor: 'center'` cho đạn và `'topleft'` cho font.
- **Thay đổi luật chơi:** thêm test trong `tests/arcade.test.js`. Bot ở cuối file phải luôn hoàn thành màn.
- **Danh tính git:** Quyen Nguyen, email noreply của GitHub (đã cấu hình local trong repo này).

## 5. Còn khác bản gốc (nợ kỹ thuật)

- Bố cục Mission 1 do tự ghép: ba đoạn nền, đường mặt đất ước lượng bằng tay, kịch bản địch tự đặt.
  MS3 thật có 3 nhánh đường; bản này chỉ có một.
- Kiểu tấn công, máu và nhịp của boss là ước lượng, không phải số liệu gốc (chưa đối chiếu video arcade).
- Bầu trời sân boss được kéo giãn từ dòng chân trời của nền, nên hơi có sọc dọc.
- Sheet gốc không có sprite người lái SV-001 (sheet Marco chỉ có cho các xe khác), nên không hiện Marco trong khoang lái.
- Vị trí đậu xe SV-001 (cuối bãi biển) là chọn để xe đi qua các đoạn dốc, chưa đối chiếu bản gốc.
- Shotgun chưa có sprite riêng. Lựu đạn của Marco vẽ bằng code.
- Âm thanh là tiếng tổng hợp; thư mục không có file âm thanh gốc.
- Tên vũ khí khi nhặt (HEAVY MACHINE GUN…) vẫn là font điểm phóng to; arcade chỉ đọc bằng giọng.
- `atlas.png` khoảng 4,6 MB (khung boss lớn). Chưa nén palette.

## 6. Lộ trình (theo thứ tự ưu tiên)

Đã xong: biển chữ và màn tiêu đề gốc; cua Chowmein Conga; xe SV-001 (logic trong `game.js`, phần "SV-001 Metal Slug"); hoàn thiện boss (nước bắn, khói, nhịp tấn công); vỏ đạn văng ra; xe SV-001 bản đầy đủ (dốc, ngồi thấp, trúng đòn, mảnh vỡ); cua lớn Ohumein Conga.

1. **Đo lại mặt đất và kịch bản.** Đối chiếu với video longplay MS3 Mission 1: vị trí lock, số lính, vị trí POW và đường đi trên xác tàu.
2. **Cua nhỏ phun bọt:** thêm đòn phun bọt cho Chowmein Conga (sheet Chowmein Conga có hàng bọt trắng); và đòn "đấm càng duỗi dài" của Ohumein Conga (hàng 6 mảnh càng ở y ~400 trên sheet, cần căn khớp vào thân).
3. **Nén atlas.** Lượng tử hoá palette khi build, hoặc tách atlas boss ra file riêng và chỉ nạp khi vào sân boss.
4. **Âm thanh.** Nếu có file âm thanh gốc (local), thêm bộ nạp theo tên sự kiện và giữ âm tổng hợp làm dự phòng.
5. **Mở rộng.**
   - Thêm hai nhánh còn lại của Mission 1: nhánh dưới nước và nhánh hang.
   - Sau đó tới Mission 2.
   - Mỗi mission là một bộ `PIECES` + `SCRIPT` + arena riêng. Nên đưa `level.js` sang dạng dữ liệu theo mission trước khi làm.

Với mỗi bước:
1. Sửa manifest rồi chạy `npm run atlas` và xem montage.
2. Viết logic kèm test.
3. Chụp màn hình bằng Playwright để soát.
4. Mở PR vào `main`.
