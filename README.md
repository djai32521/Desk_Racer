# 🏎️ 데스크 레이서 (Desk Racer)

> **Google AI Studio · Gemini API**와 **Three.js**로 만든 무료 책상 위 3D 미니카 타임트라이얼
> 나무 책상 위 노트·머그컵·연필 사이로 깔린 미니어처 서킷을 3랩 달리세요. 말 한마디로 **Gemini가 새 코스를 설계**하고, 완주하면 **AI 해설자가 주행을 분석**합니다.

**🔗 바로 플레이:** https://djai32521.github.io/Desk_Racer/
**🧪 API 키 없이 데모(자동 주행 + 미리 생성된 AI 결과):** https://djai32521.github.io/Desk_Racer/?demo

![데스크 레이서 화면](docs/demo_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 🏁 3D 타임트라이얼 | Three.js 책상 위 서킷 3랩, 랩 타임·베스트 랩·속도계·미니맵 HUD |
| 🗺️ 코스 3종 + AI 코스 | 노트 오벌 · 머그컵 헤어핀 · 연필 스프린트 + Gemini가 만든 코스 무제한 |
| ✨ AI 코스 디자이너 | "머그컵을 돌고 책 사이를 지그재그로" → Gemini 구조화 출력(JSON)으로 트랙 좌표·소품 배치 생성 |
| 🎙️ AI 레이스 해설 | 완주 후 랩 타임·이탈·충돌·최고 속도를 Gemini가 실황 해설 + 개선 팁 3가지 |
| 🤖 자동 주행 데모 | 스플라인을 따라가는 오토파일럿이 코스를 시범 주행 |
| 🕹️ 조작 | 키보드(방향키/WASD, R 재시작) · 모바일 터치 버튼 |
| 🌐 한국어 / English | 기본 한국어, 상단 버튼으로 전환 (`?lang=en`) |
| 🔒 개인정보 | 서버 없음. API 키·기록·코스는 브라우저 localStorage에만 저장 |

## 사용 방법

1. 키 없이 바로 플레이할 수 있습니다. 방향키(또는 WASD)를 누르면 카운트다운 후 출발합니다.
2. AI 기능을 쓰려면 [Google AI Studio](https://aistudio.google.com/apikey)에서 **Get API key** → 무료 키를 발급합니다.
3. 오른쪽 위 **API 키** 버튼에 붙여넣고 저장합니다. (기본 모델: `gemini-2.5-flash`)
4. **AI 코스 디자이너**에 원하는 코스를 설명하고 **코스 만들기**를 누르면 목록에 새 코스가 추가됩니다.
5. 3랩을 완주하면 **AI 레이스 해설**에 기록 분석과 팁이 나타납니다.

## 핵심 코드 — Gemini가 트랙을 JSON으로 설계

```js
const COURSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" }, description: { type: "STRING" },
    points: { type: "ARRAY", items: { type: "OBJECT", properties: { x: { type: "NUMBER" }, z: { type: "NUMBER" } } } },
    props:  { type: "ARRAY", items: { type: "OBJECT", properties: {
      type: { type: "STRING", enum: ["mug", "books", "pencil", "eraser", "sticky", "notebook"] },
      x: { type: "NUMBER" }, z: { type: "NUMBER" }, rot: { type: "NUMBER" } } } }
  },
  required: ["name", "description", "points", "props"]
};
// 받은 좌표 → Three.js CatmullRomCurve3(닫힌 곡선) → 리본 메시 트랙
const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, "centripetal");
```

모델이 준 좌표는 책상 크기에 맞게 정규화하고, 선분이 서로 교차하면 중심각 순으로 다시 정렬해 항상 달릴 수 있는 폐곡선을 만듭니다(`sanitize()`).

## 로컬 실행

빌드 과정이 없는 순수 HTML/CSS/JS(ES 모듈) 앱입니다. 모듈을 쓰므로 `file://`이 아니라 로컬 서버로 여세요.

```bash
git clone https://github.com/djai32521/Desk_Racer.git
cd Desk_Racer
npx serve .        # 또는 python -m http.server 8080
```

## 파일 구조

```
index.html   화면 구조 + SEO 메타태그 + JSON-LD + importmap(three@0.170.0)
game.js      Three.js 엔진: 절차적 텍스처, 트랙 리본, 소품, 차량 물리, 충돌, 랩 타이밍, 카메라, 미니맵
courses.js   내장 코스 3종 + 데모용 AI 코스/해설
app.js       UI, 기록, Gemini 호출(코스 디자이너 · 레이스 해설)
i18n.js      한국어/영어 문구
styles.css   스타일 (반응형, 모바일 터치 버튼)
```

## 시리즈: Google AI Studio로 만드는 AI 앱 17선

5. 마법사 체스 3D
6. **데스크 레이서** ← 지금 보는 앱
7. 3D 털 시뮬레이션

## 라이선스

MIT

---

### English

**Desk Racer** — a tabletop mini-car time-trial built with Three.js and Google AI Studio (Gemini API). Race three laps around a miniature circuit laid out between a notebook, a coffee mug and pencils. Describe a course in plain words and Gemini designs the track points and desk props as structured JSON; finish a race and a Gemini commentator analyzes your laps. Playable without an API key (`?demo` adds autopilot and pre-generated AI results). Korean by default, English via the top-right toggle.
