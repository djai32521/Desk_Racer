// 내장 코스 + ?demo 용 "미리 생성된 AI 코스"(Gemini 응답 예시). 좌표 단위: 책상 위 x[-11,11], z[-6.5,6.5]
export const BUILTIN = [
  {
    id: "oval", name: { ko: "노트 오벌", en: "Notebook Oval" }, desc: { ko: "입문용 고속 오벌. 노트 옆 긴 직선이 포인트.", en: "A fast beginner oval with a long straight beside the notebook." },
    points: [[-8, -3.6], [-3, -4.4], [3, -4.4], [8, -3.6], [9.6, 0], [8, 3.6], [3, 4.4], [-3, 4.4], [-8, 3.6], [-9.6, 0]],
    props: [{ type: "notebook", x: 0, z: 0, rot: 0.08 }, { type: "pencil", x: 2.6, z: -2.9, rot: 0.06 }, { type: "mug", x: 10.2, z: -5.6 }, { type: "sticky", x: -10.3, z: 5.6, rot: 0.2 }],
  },
  {
    id: "mug", name: { ko: "머그컵 헤어핀", en: "Mug Hairpin" }, desc: { ko: "머그컵을 감아 도는 급커브와 지우개 시케인.", en: "A tight hairpin around the mug plus an eraser chicane." },
    points: [[-9, -4], [-2, -5], [4, -4.8], [8.6, -3.2], [9.4, 0.6], [7.2, 3.6], [4, 2.2], [2.2, -0.6], [-0.6, 0.2], [-1.4, 3.6], [-5, 5], [-8.8, 3.2], [-9.8, -0.6]],
    props: [{ type: "mug", x: 6.4, z: 0 }, { type: "eraser", x: 0.4, z: 3.2, rot: 0.5 }, { type: "books", x: -5.4, z: 0.6, rot: -0.15 }, { type: "pencil", x: 2, z: -2.6, rot: -0.2 }, { type: "sticky", x: 10.3, z: 5.4, rot: -0.3 }],
  },
  {
    id: "sprint", name: { ko: "연필 스프린트", en: "Pencil Sprint" }, desc: { ko: "두 개의 긴 직선과 S자 시케인. 브레이킹 승부.", en: "Two long straights and an S-chicane. Win it on the brakes." },
    points: [[-10, -5], [0, -5.2], [9.6, -5], [10.2, -2.6], [7, -1.4], [4, -2.2], [1, -0.6], [3.6, 1.4], [9.6, 2.4], [9.8, 5], [0, 5.4], [-10, 5], [-10.6, 0]],
    props: [{ type: "pencil", x: 0, z: -3.4, rot: 0 }, { type: "pencil", x: -2, z: 3.6, rot: 0.04 }, { type: "books", x: -5, z: 0.2, rot: 0.1 }, { type: "eraser", x: 6.6, z: 0.4, rot: 0.3 }, { type: "mug", x: -10.6, z: -6.4 }],
  },
];

export const DEMO_AI = [
  {
    id: "ai_demo_1", ai: true,
    prompt: { ko: "머그컵을 크게 한 바퀴 돌고 책 사이를 지그재그로 빠지는 테크니컬 코스", en: "A technical course that loops wide around the mug and zigzags between the books" },
    name: { ko: "카페인 지그재그", en: "Caffeine Zigzag" },
    desc: { ko: "머그컵 외곽을 크게 돈 뒤 책 더미 사이 지그재그 3연속. 리듬감이 핵심입니다.", en: "A wide sweep around the mug, then three zigzags between book stacks. Rhythm is everything." },
    points: [[-9.6, -4.6], [-4, -5.2], [1, -4.2], [4.4, -5.4], [8.6, -5], [10.2, -1.6], [9, 2.4], [5.6, 3.4], [3, 1], [0.4, 3.8], [-2.4, 1], [-5, 4.4], [-9, 4.6], [-10.4, 0]],
    props: [{ type: "mug", x: 7.2, z: -1.6 }, { type: "books", x: 1.6, z: 3.4, rot: 0.2 }, { type: "books", x: -3.8, z: 3.2, rot: -0.2 }, { type: "books", x: -1, z: -1.2, rot: 0.05 }, { type: "eraser", x: -7, z: 0, rot: 0.4 }, { type: "pencil", x: -3, z: -3, rot: 0.1 }],
  },
];

// ?demo 에서 쓰는 사전 생성 해설 (Gemini 응답 예시를 템플릿화)
export const DEMO_COMMENTARY = {
  ko: (s) => `🎙️ 출발 신호와 함께 ${s.course}의 첫 코너를 깔끔하게 진입했습니다! 베스트 랩 ${s.best}, 총 ${s.total}의 기록이네요.\n\n📊 랩별로 보면 ${s.laps}. ${s.off > 0 ? `트랙 이탈 ${s.off}회가 가장 큰 손실이었습니다. 이탈 한 번에 약 0.4초씩 잃고 있어요.` : "트랙 이탈 0회, 아주 깔끔한 라인이었습니다."} 최고 속도는 ${s.top} km/h.\n\n🛠️ 다음 랩 팁: ① 긴 직선 끝에서 브레이크를 반 박자 먼저 ② 헤어핀은 바깥→안쪽→바깥 라인 ③ 소품과의 충돌(${s.hits}회)을 줄이면 1초 이상 단축 가능!`,
  en: (s) => `🎙️ Lights out and a clean entry into the first corner of ${s.course}! Best lap ${s.best}, total ${s.total}.\n\n📊 Lap by lap: ${s.laps}. ${s.off > 0 ? `The ${s.off} off-track moments cost the most — roughly 0.4 s each.` : "Zero off-track moments — a beautifully clean line."} Top speed ${s.top} km/h.\n\n🛠️ Tips: ① brake half a beat earlier at the end of the long straight ② take hairpins outside→inside→outside ③ cut the ${s.hits} prop hits and you'll find over a second!`,
};
