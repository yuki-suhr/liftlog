// A cheer at the bottom of a logged workout. One per day (picked by the
// workout's date, so it stays the same all day). Each line: [en, ko, es].
window.LIFTLOG_CHEERS = (function () {
  var ALL = [
    ['Good job! You showed up for yourself.', '잘했어! 오늘도 나를 위해 나왔네.', '¡Buen trabajo! Viniste por ti.'],
    ['Look at you, actually doing the thing.', '진짜 해냈네, 멋지다.', 'Mírate, haciéndolo de verdad.'],
    ['Future you says thank you.', '미래의 내가 고맙대.', 'Tu yo del futuro te da las gracias.'],
    ['Another one in the books.', '오늘도 기록 하나 추가!', 'Uno más en el libro.'],
    ['You didn’t feel like it, and you did it anyway. That’s the whole secret.', '하기 싫어도 했잖아. 그게 비결이야.', 'No tenías ganas y lo hiciste igual. Ese es el secreto.'],
    ['Strong looks good on you.', '강한 모습 너무 잘 어울려.', 'Lo fuerte te queda bien.'],
    ['Small wins add up. This was one.', '작은 성공이 쌓여. 오늘도 하나.', 'Las pequeñas victorias suman. Esta fue una.'],
    ['Proud of you. Seriously.', '진심으로 자랑스러워.', 'Orgullo de ti. En serio.'],
    ['Done is better than perfect.', '완벽보다 끝낸 게 더 좋아.', 'Hecho es mejor que perfecto.'],
    ['That’s how habits are made.', '습관은 이렇게 만들어져.', 'Así se crean los hábitos.'],
    ['Your muscles are taking notes.', '근육이 다 기억하고 있어.', 'Tus músculos están tomando nota.'],
    ['Consistency era unlocked.', '꾸준함 모드 ON.', 'Modo constancia: activado.'],
    ['Go drink some water, you earned it.', '물 한 잔 마셔. 그럴 자격 있어.', 'Ve a tomar agua, te lo ganaste.'],
    ['One more step toward the goal.', '목표에 한 걸음 더 가까이.', 'Un paso más hacia tu meta.'],
    ['Main character energy.', '오늘은 주인공 에너지.', 'Energía de protagonista.'],
    ['You kept a promise to yourself today.', '오늘 나와의 약속을 지켰어.', 'Hoy cumpliste una promesa contigo.'],
    ['Slay. Rest. Repeat.', '해내고. 쉬고. 반복.', 'Arrasa. Descansa. Repite.'],
    ['Nobody can do these reps for you, and you did them.', '이 반복은 아무도 대신 못 해. 근데 해냈지.', 'Nadie puede hacer estas repeticiones por ti, y las hiciste.'],
    ['Stronger than last week.', '지난주보다 더 강해졌어.', 'Más fuerte que la semana pasada.'],
    ['Hot girl workout: complete.', '핫걸 운동 완료.', 'Entrenamiento de chica fuerte: completo.'],
    ['Your body says thanks for the love.', '몸이 고맙다고 하네.', 'Tu cuerpo te agradece el cariño.'],
    ['Discipline looks cute on you.', '꾸준함이 너한테 잘 어울려.', 'La disciplina te queda linda.'],
    ['That was a good one.', '오늘 운동 좋았다.', 'Ese estuvo bueno.'],
    ['Rest up. Growth happens now.', '푹 쉬어. 근육은 지금 자라.', 'Descansa. Ahora es cuando creces.'],
    ['You’re building something here.', '너 지금 뭔가 만들어가고 있어.', 'Estás construyendo algo.'],
    ['Big energy today.', '오늘 에너지 최고.', 'Mucha energía hoy.'],
    ['Logged and locked in.', '기록 완료, 집중 완료.', 'Registrado y enfocado.'],
    ['The hardest part was walking in. You crushed it.', '제일 어려운 건 시작이었어. 완전 잘했어.', 'Lo más difícil era llegar. Lo lograste.'],
    ['Not bad at all. Actually, great.', '나쁘지 않아. 아니, 완전 좋아.', 'Nada mal. De hecho, genial.'],
    ['Your glutes will remember this.', '엉덩이가 오늘을 기억할 거야.', 'Tus glúteos recordarán esto.'],
    ['One workout closer to your goals.', '목표까지 운동 하나 더 가까워졌어.', 'Un entrenamiento más cerca de tus metas.'],
    ['Showing up is a flex.', '나오는 것 자체가 멋이야.', 'Presentarte ya es un logro.'],
    ['You’re the type of person who works out now.', '이제 넌 운동하는 사람이야.', 'Ahora eres de las que entrenan.'],
    ['Tiny bit stronger than yesterday.', '어제보다 아주 조금 더 강해졌어.', 'Un poquito más fuerte que ayer.'],
    ['Treat yourself to a good stretch.', '스트레칭으로 나한테 선물 주기.', 'Regálate un buen estiramiento.'],
    ['Your effort today counts.', '오늘 노력은 다 카운트돼.', 'Tu esfuerzo de hoy cuenta.'],
    ['Keep stacking days like this.', '이런 날을 계속 쌓아가자.', 'Sigue sumando días como este.'],
    ['Look who didn’t skip.', '오늘 안 빠진 사람 누구게?', 'Mira quién no faltó.'],
    ['Sweaty and proud.', '땀 흘리고 뿌듯하게.', 'Sudada y orgullosa.'],
    ['You make this look easy.', '너무 쉽게 하는 것 같아.', 'Haces que parezca fácil.'],
    ['Oh my God, you showed up for yourself today. Be proud of that.', '세상에, 오늘도 나를 위해 나왔어. 진짜 자랑스러워해도 돼.', 'Dios mío, hoy viniste por ti. Siéntete orgullosa.'],
    ['You showed up for yourself, and that’s what matters.', '나를 위해 나왔다는 것, 그게 제일 중요해.', 'Viniste por ti, y eso es lo que importa.'],
    ['Okay but who said you could be this dedicated?', '아니 누가 이렇게까지 열심히 하래?', '¿Pero quién te dijo que podías ser tan dedicada?'],
    ['Main character just finished her workout.', '주인공 방금 운동 끝냄.', 'La protagonista acaba de terminar su entrenamiento.'],
    ['Literally obsessed with how consistent you are.', '너 꾸준한 거 진짜 너무 멋있어.', 'Literal, me encanta lo constante que eres.']
  ];
  var NEW_YEAR = [
    ['Dang, already started on the New Year’s resolution?', '와, 벌써 새해 목표 시작했어?', '¡Vaya! ¿Ya empezaste con el propósito de Año Nuevo?'],
    ['New year, same you, just stronger.', '새해, 같은 나, 근데 더 강하게.', 'Año nuevo, misma tú, pero más fuerte.'],
    ['Resolution: kept.', '새해 목표: 지키는 중.', 'Propósito: cumplido.']
  ];
  var MONDAY = [
    ['Monday done. The whole week is yours.', '월요일 클리어. 이번 주는 네 거야.', 'Lunes listo. La semana es tuya.'],
    ['Starting the week strong.', '한 주를 힘차게 시작!', 'Empezando la semana con fuerza.']
  ];
  var FRIDAY = [['Friday workout? Respect.', '금요일에 운동? 존경해.', '¿Entrenar un viernes? Respeto.']];
  var WEEKEND = [
    ['Weekend workout? You’re different.', '주말에 운동? 너 좀 다르다.', '¿Entrenar el fin de semana? Eres otra cosa.'],
    ['Oh my God, working out on the weekend? You’re a different species.', '세상에, 주말에 운동? 너 완전 다른 종족이야.', 'Dios mío, ¿entrenando el fin de semana? Eres de otra especie.']
  ];
  var LANGS = { en: 0, ko: 1, es: 2 };

  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h; }
  // date = 'YYYY-MM-DD'
  function pick(date, lang) {
    var p = date.split('-'), m = +p[1], d = +p[2];
    var day = new Date(+p[0], m - 1, d).getDay(), h = hash(date), list = ALL;
    if (m === 1 && d <= 14) list = NEW_YEAR;
    else if (day === 1 && h % 3 === 0) list = MONDAY;
    else if (day === 5 && h % 3 === 0) list = FRIDAY;
    else if ((day === 0 || day === 6) && h % 3 === 0) list = WEEKEND;
    return list[h % list.length][LANGS[lang] || 0];
  }
  return { pick: pick, count: ALL.length };
})();
