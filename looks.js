// "Look" goals: what people want in plain words, mapped to muscles and a
// ready plan. Matching a typed description is plain keyword search (free,
// offline, no AI). Each look:
//   g    = group: looks in one group compete, the typed words pick lean or grow
//   s    = style: 'tone' (lean, not bulky) or 'grow' (add size)
//   m    = muscle ids (see MUSCLES in app.js)
//   plan = [exercise, sets, reps, unit?]  unit: 's' = seconds, 'side' = each side
//   f    = times a week
//   kw   = words that pick it (lowercase, accents removed; en / ko / es)
(function () {
  'use strict';
  var LOOKS = [
    { id: 'backline', g: 'back', s: 'tone', m: ['lowback', 'midback', 'lats'], f: 2,
      name: { en: 'Toned back with a line down the middle', ko: '가운데 라인이 보이는 탄탄한 등', es: 'Espalda tonificada con línea en el centro' },
      why: { en: 'That center line is the groove between the two long muscles along your spine (lower back). Rows and pulldowns firm the middle and sides of your back so it looks tight, not wide and bulky. The line shows more as body fat goes down.',
        ko: '가운데 라인은 척추 양옆의 긴 근육(허리 근육) 사이의 홈이에요. 로우와 풀다운이 등 가운데와 옆을 탄탄하게 해서 넓거나 두껍지 않게 보여요. 체지방이 줄수록 라인이 더 잘 보여요.',
        es: 'Esa línea es el surco entre los dos músculos largos a lo largo de la columna (zona lumbar). Los remos y jalones afirman el centro y los lados de la espalda para que se vea firme, no ancha ni voluminosa. La línea se nota más al bajar la grasa corporal.' },
      plan: [['Back extension', 3, '12–15'], ['Seated row', 3, '12–15'], ['Lat pulldown', 3, '12–15'], ['Face pull', 2, '15']],
      kw: ['back', 'spine', 'line', 'groove', 'definition', 'defined back', 'toned back', '등', '척추', '등 라인', 'espalda', 'columna', 'linea'] },
    { id: 'vtaper', g: 'back', s: 'grow', m: ['lats', 'sidedelt'], f: 2,
      name: { en: 'Wider back, smaller-looking waist', ko: '넓은 등, 더 잘록해 보이는 허리', es: 'Espalda más ancha, cintura que se ve más pequeña' },
      why: { en: 'Your lats (the wing-shaped muscles at your sides) and side shoulders make the top of your body wider, so your waist looks smaller next to them. This is the V shape.',
        ko: '광배근(옆구리 쪽 날개 모양 근육)과 옆 어깨가 상체를 넓혀서 허리가 상대적으로 작아 보여요. 이게 V라인이에요.',
        es: 'Los dorsales (los músculos en forma de ala a los lados) y los hombros laterales ensanchan la parte de arriba, así la cintura se ve más pequeña. Es la forma en V.' },
      plan: [['Lat pulldown', 4, '8–12'], ['Single-arm dumbbell row', 3, '10', 'side'], ['Straight-arm pulldown', 3, '12'], ['Lateral raise', 3, '12–15']],
      kw: ['wide back', 'wider back', 'v shape', 'v-shape', 'v taper', 'wings', 'lats', 'bigger back', '넓은 등', '광배', '역삼각', 'v라인', 'espalda ancha', 'dorsales', 'forma de v'] },
    { id: 'posture', g: 'posture', s: 'tone', m: ['midback', 'reardelt', 'traps'], f: 2,
      name: { en: 'Better posture, shoulders back', ko: '바른 자세, 펴진 어깨', es: 'Mejor postura, hombros hacia atrás' },
      why: { en: 'Rounded shoulders usually mean the muscles between and behind your shoulder blades are weak. Strengthening them pulls your shoulders back so you stand taller.',
        ko: '어깨가 말리는 건 보통 견갑골 사이와 뒤쪽 근육이 약해서예요. 이 근육을 강화하면 어깨가 뒤로 펴져서 더 곧게 서게 돼요.',
        es: 'Los hombros caídos suelen venir de músculos débiles entre y detrás de los omóplatos. Fortalecerlos lleva los hombros hacia atrás y te hace estar más erguida.' },
      plan: [['Face pull', 3, '15'], ['Band pull-apart', 3, '15–20'], ['Seated row', 3, '12'], ['Rear delt fly', 3, '15']],
      kw: ['posture', 'hunch', 'slouch', 'rounded shoulders', 'stand tall', 'tech neck', '자세', '라운드숄더', '말린 어깨', '굽은', '거북목', 'postura', 'encorvad', 'hombros caidos'] },
    { id: 'heartglutes', g: 'glutes', s: 'grow', m: ['glutemax', 'upperglute', 'glutemed'], f: 3,
      name: { en: 'Rounder, heart-shaped glutes', ko: '동글한 하트 모양 엉덩이', es: 'Glúteos más redondos, en forma de corazón' },
      why: { en: 'A heart shape is fuller at the top and sides and round underneath. Hip thrusts and Romanian deadlifts build the big glute (size and roundness). Abduction fills the upper sides so the top looks wider. Some of the shape is genetics, but every glute can get rounder.',
        ko: '하트 모양은 위와 옆이 꽉 차고 아래가 둥근 모양이에요. 힙 쓰러스트와 루마니안 데드리프트가 큰 엉덩이 근육(크기와 둥근 모양)을 키우고, 힙 어브덕션이 위쪽 옆을 채워서 윗부분이 넓어 보여요. 모양은 타고난 부분도 있지만 누구나 더 둥글어질 수 있어요.',
        es: 'La forma de corazón es más llena arriba y a los lados y redonda abajo. El hip thrust y el peso muerto rumano desarrollan el glúteo mayor (tamaño y redondez). La abducción rellena los lados de arriba para que se vea más ancho. Parte de la forma es genética, pero todos los glúteos pueden redondearse.' },
      plan: [['Hip thrust', 4, '8–12'], ['Romanian deadlift', 3, '10'], ['Bulgarian split squat', 3, '10', 'side'], ['Hip abduction machine', 3, '15'], ['Cable kickback', 3, '12', 'side']],
      kw: ['glute', 'butt', 'booty', 'bum', 'ass', 'peach', 'bubble', 'heart', 'round', 'bigger butt', 'grow my butt', '엉덩이', '힙', '애플힙', '하트', '둔근', 'gluteo', 'pompa', 'nalga', 'trasero', 'culo', 'cola', 'corazon', 'redond'] },
    { id: 'hipdips', g: 'hipdips', s: 'tone', m: ['glutemed', 'glutemin'], f: 3,
      name: { en: 'Fill out hip dips (side glutes)', ko: '골반 옆 꺼짐(힙딥) 채우기', es: 'Rellenar los hip dips (glúteo lateral)' },
      why: { en: 'Hip dips are the dip between your hip bone and thigh. Part of it is your bone shape, which training can’t change. Growing the side glutes (glute medius) fills the area above it and makes the curve smoother.',
        ko: '힙딥은 골반뼈와 허벅지 사이가 들어간 부분이에요. 일부는 뼈 모양이라 운동으로 바뀌지 않아요. 옆 엉덩이(중둔근)를 키우면 그 위가 채워져서 곡선이 더 부드러워져요.',
        es: 'Los hip dips son el hundimiento entre el hueso de la cadera y el muslo. Una parte es la forma del hueso, que el ejercicio no cambia. Desarrollar el glúteo lateral (glúteo medio) rellena la zona de arriba y suaviza la curva.' },
      plan: [['Hip abduction machine', 3, '15'], ['Cable hip abduction', 3, '12', 'side'], ['Curtsy lunge', 3, '10', 'side'], ['Banded lateral walk', 2, '12', 'side'], ['Side-lying leg raise', 2, '15', 'side']],
      kw: ['hip dip', 'hipdip', 'side glute', 'side butt', 'hips', 'wider hips', 'violin', '힙딥', '골반', '옆엉덩이', '옆 엉덩이', '중둔근', 'cadera', 'gluteo lateral', 'gluteo medio'] },
    { id: 'shelf', g: 'shelf', s: 'grow', m: ['upperglute', 'glutemax'], f: 2,
      name: { en: 'Lifted upper glutes (the “shelf”)', ko: '올라붙은 윗엉덩이 (선반 라인)', es: 'Glúteo superior levantado (el “estante”)' },
      why: { en: 'The shelf is the top part of your glutes, right under your waist. Leaning forward a little and pushing the leg out or back aims the work there, so your butt looks higher and more lifted.',
        ko: '선반 라인은 허리 바로 아래 엉덩이 윗부분이에요. 몸을 살짝 앞으로 숙이고 다리를 옆이나 뒤로 밀면 그 부분에 자극이 가서 엉덩이가 더 높고 올라붙어 보여요.',
        es: 'El estante es la parte de arriba del glúteo, justo bajo la cintura. Inclinarte un poco hacia delante y empujar la pierna hacia afuera o atrás trabaja esa zona, y el glúteo se ve más alto y levantado.' },
      plan: [['Hip abduction machine', 3, '15'], ['Cable kickback', 3, '12–15', 'side'], ['Back extension', 3, '12–15'], ['Hip thrust', 3, '10–12']],
      kw: ['shelf', 'upper glute', 'lift', 'lifted', 'perky', 'saggy', 'flat butt', '윗엉덩이', '처진', '납작', 'levant', 'gluteo superior', 'caid', 'plano'] },
    { id: 'leanarms', g: 'arms', s: 'tone', m: ['triceps', 'biceps', 'sidedelt'], f: 2,
      name: { en: 'Lean, defined arms (not bulky)', ko: '날씬하고 탄탄한 팔 (두껍지 않게)', es: 'Brazos definidos y delgados (sin volumen)' },
      why: { en: 'The back of your arm is mostly triceps, about two thirds of your upper arm, so firming it is mostly triceps work. Light side-shoulder work adds a small cap for definition. Getting bulky takes years of heavy lifting and eating a lot, so moderate weight for 12–15 reps keeps arms lean.',
        ko: '팔 뒤쪽은 대부분 삼두근(위팔의 약 2/3)이라, 팔뚝을 탄탄하게 하려면 주로 삼두 운동을 해요. 가벼운 옆 어깨 운동은 선명한 라인을 만들어요. 우람해지려면 몇 년간 무겁게 들고 많이 먹어야 하니까, 적당한 무게로 12–15회 하면 팔이 날씬하게 유지돼요.',
        es: 'La parte de atrás del brazo es sobre todo tríceps, unas dos terceras partes del brazo, así que afirmarlo es trabajo de tríceps. Un poco de hombro lateral le da definición. Ganar volumen lleva años de pesos altos y comer mucho, así que un peso moderado en 12–15 repeticiones mantiene los brazos delgados.' },
      plan: [['Tricep pushdown', 3, '12–15'], ['Overhead tricep extension', 3, '12–15'], ['Hammer curl', 3, '12–15'], ['Lateral raise', 3, '15']],
      kw: ['arm', 'tricep', 'bicep', 'bingo', 'flabby', 'jiggle', 'batwing', 'muscle mommy', '팔', '팔뚝', '이두', '삼두', '물렁', '덜렁', 'brazo', 'triceps', 'biceps', 'flacid', 'colgad'] },
    { id: 'bigarms', g: 'arms', s: 'grow', m: ['biceps', 'triceps', 'forearms'], f: 2,
      name: { en: 'Bigger, stronger arms', ko: '더 굵고 강한 팔', es: 'Brazos más grandes y fuertes' },
      why: { en: 'Arm size is mostly triceps (back) and biceps (front). Heavier weights for 8–12 reps, adding a little weight when it gets easy, make them grow.',
        ko: '팔 굵기는 주로 삼두(뒤)와 이두(앞)예요. 8–12회 할 수 있는 무게로 하고 쉬워지면 조금씩 무게를 올리면 커져요.',
        es: 'El tamaño del brazo es sobre todo tríceps (atrás) y bíceps (delante). Pesos más altos en 8–12 repeticiones, subiendo un poco cuando sea fácil, los hacen crecer.' },
      plan: [['Skull crusher', 3, '8–12'], ['Bicep curl', 3, '8–12'], ['Tricep pushdown', 3, '10–12'], ['Hammer curl', 3, '10–12']],
      kw: [] },
    { id: 'abs', g: 'abs', s: 'tone', m: ['abs', 'obliques'], f: 3,
      name: { en: 'Flat stomach, visible abs', ko: '납작한 배, 보이는 복근', es: 'Abdomen plano, abdominales marcados' },
      why: { en: 'Core work makes your abs stronger and firmer and helps you stand tall, which flattens the look of your stomach. Whether you can see abs depends mostly on body fat, and you can’t burn fat from one spot, so eating and overall activity matter too.',
        ko: '코어 운동은 복근을 강하고 탄탄하게 하고 자세를 바르게 해서 배가 납작해 보여요. 복근이 보이는지는 주로 체지방에 달려 있고, 한 부위만 지방을 뺄 수는 없어서 식단과 전체 활동량도 중요해요.',
        es: 'El trabajo de core hace los abdominales más fuertes y firmes y te ayuda a estar erguida, lo que aplana el abdomen. Que se vean depende sobre todo de la grasa corporal, y no se puede quemar grasa de un solo sitio, así que la comida y la actividad general también cuentan.' },
      plan: [['Dead bug', 3, '10', 'side'], ['Plank', 3, '30–45', 's'], ['Reverse crunch', 3, '12–15'], ['Cable crunch', 3, '12–15']],
      kw: ['abs', 'six pack', 'sixpack', '6 pack', 'flat stomach', 'stomach', 'belly', 'tummy', 'core', 'pooch', '복근', '배', '뱃살', '코어', '식스팩', '아랫배', 'abdom', 'panza', 'barriga', 'vientre', 'six-pack'] },
    { id: 'waist', g: 'waist', s: 'tone', m: ['sidedelt', 'lats', 'glutemax', 'abs'], f: 2,
      name: { en: 'Snatched waist, hourglass look', ko: '잘록한 허리, 모래시계 라인', es: 'Cintura marcada, silueta de reloj de arena' },
      why: { en: 'A waist looks smaller when your shoulders, back and glutes are fuller around it. So this plan builds those and trains the deep core to keep your middle tight. Heavy side-bend or twisting work can thicken the waist, so it’s left out.',
        ko: '어깨, 등, 엉덩이가 채워지면 그 사이 허리가 더 잘록해 보여요. 그래서 이 플랜은 그 부위를 키우고 속 코어로 허리를 탄탄하게 잡아요. 무거운 옆구리 굽히기나 비틀기는 허리를 두껍게 할 수 있어서 뺐어요.',
        es: 'La cintura se ve más pequeña cuando los hombros, la espalda y los glúteos están más llenos alrededor. Este plan los desarrolla y trabaja el core profundo para mantener el centro firme. Las flexiones laterales o giros con mucho peso pueden ensanchar la cintura, así que no se incluyen.' },
      plan: [['Lateral raise', 3, '12–15'], ['Lat pulldown', 3, '10–12'], ['Hip thrust', 3, '10–12'], ['Dead bug', 3, '10', 'side']],
      kw: ['waist', 'snatched', 'hourglass', 'curvy', 'curves', 'love handle', 'muffin', 'slim waist', '허리', '개미허리', '모래시계', '잘록', '옆구리', '러브핸들', 'cintura', 'reloj de arena', 'curvas', 'llantitas', 'rollitos'] },
    { id: 'leanlegs', g: 'legs', s: 'tone', m: ['quads', 'hams', 'adductors'], f: 2,
      name: { en: 'Toned, lean legs', ko: '탄탄하고 날씬한 다리', es: 'Piernas tonificadas y delgadas' },
      why: { en: 'Firm legs come from the front (quads) and back (hamstrings) of your thighs plus the inner thighs. Moderate weight for 12–15 reps tones them without adding much size.',
        ko: '탄탄한 다리는 허벅지 앞(대퇴사두), 뒤(햄스트링), 안쪽 근육에서 나와요. 적당한 무게로 12–15회 하면 크게 키우지 않고 탄탄해져요.',
        es: 'Las piernas firmes vienen de la parte delantera (cuádriceps), trasera (isquios) e interna del muslo. Peso moderado en 12–15 repeticiones las tonifica sin mucho volumen.' },
      plan: [['Leg press', 3, '12–15'], ['Romanian deadlift', 3, '12'], ['Lunge', 3, '10', 'side'], ['Hip adduction machine', 3, '15']],
      kw: ['leg', 'thigh', 'quad', 'hamstring', 'cellulite', '다리', '허벅지', '하체', '셀룰라이트', 'pierna', 'muslo', 'cuadricep', 'isquio', 'celulitis'] },
    { id: 'stronglegs', g: 'legs', s: 'grow', m: ['quads', 'hams', 'glutemax'], f: 2,
      name: { en: 'Bigger, stronger legs', ko: '더 크고 강한 다리', es: 'Piernas más grandes y fuertes' },
      why: { en: 'Squats and leg presses build the front of your thighs, Romanian deadlifts and curls the back. Heavier sets of 8–12 add size and strength.',
        ko: '스쿼트와 레그 프레스는 허벅지 앞을, 루마니안 데드리프트와 레그 컬은 뒤를 키워요. 8–12회 무겁게 하면 크기와 힘이 늘어요.',
        es: 'Las sentadillas y la prensa desarrollan la parte delantera del muslo, el peso muerto rumano y el curl la trasera. Series pesadas de 8–12 añaden tamaño y fuerza.' },
      plan: [['Squat', 4, '8–10'], ['Leg press', 3, '10–12'], ['Romanian deadlift', 3, '8–10'], ['Leg curl', 3, '10–12']],
      kw: [] },
    { id: 'innerthigh', g: 'inner', s: 'tone', m: ['adductors'], f: 2,
      name: { en: 'Firm inner thighs', ko: '탄탄한 허벅지 안쪽', es: 'Muslos internos firmes' },
      why: { en: 'The inner thigh muscles (adductors) squeeze your legs together. Training them firms the area and helps your hips and knees stay stable. A thigh gap is mostly bone shape, not muscle.',
        ko: '허벅지 안쪽 근육(내전근)은 다리를 모아요. 이 근육을 운동하면 탄탄해지고 골반과 무릎이 안정돼요. 허벅지 사이 틈은 주로 뼈 모양이지 근육 때문이 아니에요.',
        es: 'Los músculos internos del muslo (aductores) juntan las piernas. Entrenarlos afirma la zona y estabiliza caderas y rodillas. El espacio entre muslos depende sobre todo del hueso, no del músculo.' },
      plan: [['Hip adduction machine', 3, '15'], ['Sumo squat', 3, '12'], ['Copenhagen plank', 2, '20', 's']],
      kw: ['inner thigh', 'inner thighs', 'thigh gap', 'adductor', '허벅지 안쪽', '안쪽 허벅지', '내전근', '허벅지 사이', 'muslo interno', 'entrepierna', 'aductor'] },
    { id: 'calves', g: 'calves', s: 'tone', m: ['calves'], f: 2,
      name: { en: 'Shapely calves', ko: '예쁜 종아리 라인', es: 'Pantorrillas con forma' },
      why: { en: 'Straight-leg raises shape the upper calf, bent-knee raises the lower part. Slow reps with a pause at the top work best.',
        ko: '다리를 편 카프 레이즈는 종아리 윗부분을, 무릎을 굽힌 건 아랫부분을 만들어요. 천천히 하고 위에서 잠깐 멈추는 게 가장 좋아요.',
        es: 'Las elevaciones con pierna recta forman la parte alta de la pantorrilla, con rodilla doblada la baja. Repeticiones lentas con pausa arriba funcionan mejor.' },
      plan: [['Calf raise', 3, '15'], ['Seated calf raise', 3, '15']],
      kw: ['calf', 'calves', '종아리', 'pantorrilla', 'gemelo'] },
    { id: 'shoulders', g: 'shoulders', s: 'tone', m: ['sidedelt', 'reardelt', 'frontdelt'], f: 2,
      name: { en: 'Rounder, defined shoulders', ko: '동그랗고 선명한 어깨', es: 'Hombros redondeados y definidos' },
      why: { en: 'Side shoulders give that rounded cap, rear shoulders balance it from behind. Light weights and higher reps are enough, shoulders respond well.',
        ko: '옆 어깨가 동그란 라인을 만들고, 뒤 어깨가 뒤에서 균형을 잡아요. 어깨는 반응이 좋아서 가벼운 무게로 많이 해도 충분해요.',
        es: 'El hombro lateral da esa forma redonda y el posterior equilibra desde atrás. Pesos ligeros y más repeticiones bastan, los hombros responden bien.' },
      plan: [['Lateral raise', 3, '12–15'], ['Shoulder press', 3, '10–12'], ['Rear delt fly', 3, '15'], ['Cable lateral raise', 2, '12–15', 'side']],
      kw: ['shoulder', 'delt', 'cap', '어깨', '삼각근', 'hombro', 'deltoid'] },
    { id: 'chest', g: 'chest', s: 'tone', m: ['chest'], f: 2,
      name: { en: 'Lifted, firmer chest', ko: '올라붙은 탄탄한 가슴', es: 'Pecho más firme y levantado' },
      why: { en: 'Chest muscles sit under the chest. Firming them, especially the upper part with incline pressing, gives a more lifted look. It won’t change breast size.',
        ko: '가슴 근육은 가슴 아래쪽에 있어요. 특히 인클라인 프레스로 윗부분을 탄탄하게 하면 더 올라붙어 보여요. 가슴 크기 자체는 바뀌지 않아요.',
        es: 'Los músculos pectorales están debajo del pecho. Afirmarlos, sobre todo la parte alta con press inclinado, da un aspecto más levantado. No cambia el tamaño del pecho.' },
      plan: [['Incline dumbbell press', 3, '10–12'], ['Push-up', 3, '8–12'], ['Cable chest fly', 3, '12–15']],
      kw: ['chest', 'pec', 'boob', 'bust', 'breast', '가슴', 'pecho', 'busto', 'pectoral'] },
    { id: 'strong', g: 'strong', s: 'grow', m: ['quads', 'glutemax', 'lats', 'chest', 'hams'], f: 3,
      name: { en: 'Stronger all over', ko: '전체적으로 더 강하게', es: 'Más fuerza en todo el cuerpo' },
      why: { en: 'Big moves that use many muscles at once build the most strength: a squat, a hinge, a push and a pull. Add a little weight when you hit the top of the rep range.',
        ko: '한 번에 많은 근육을 쓰는 큰 동작이 힘을 가장 많이 키워요: 스쿼트, 힙 힌지, 밀기, 당기기. 목표 횟수 끝까지 되면 무게를 조금 올려요.',
        es: 'Los movimientos grandes que usan muchos músculos dan más fuerza: una sentadilla, una bisagra, un empuje y un jalón. Sube un poco el peso cuando llegues al máximo de repeticiones.' },
      plan: [['Squat', 3, '6–10'], ['Romanian deadlift', 3, '8–10'], ['Bench press', 3, '6–10'], ['Lat pulldown', 3, '8–10'], ['Seated row', 3, '8–10']],
      kw: ['strong', 'stronger', 'strength', 'powerful', 'full body', 'overall', '힘', '근력', '강해', '전신', 'fuerza', 'fuerte', 'cuerpo completo'] },
    { id: 'toneall', g: 'toneall', s: 'tone', m: ['glutemax', 'quads', 'lats', 'triceps', 'abs'], f: 3,
      name: { en: 'Lean and toned all over', ko: '전체적으로 슬림하고 탄탄하게', es: 'Delgada y tonificada en todo el cuerpo' },
      why: { en: '“Toned” is some muscle plus less body fat. Full-body strength training 2–3 days a week builds the muscle, and walking plus enough protein help with the rest. You can’t burn fat from one spot.',
        ko: '“탄탄함”은 약간의 근육 + 적은 체지방이에요. 주 2–3회 전신 근력 운동으로 근육을 만들고, 걷기와 충분한 단백질이 나머지를 도와요. 한 부위만 지방을 뺄 수는 없어요.',
        es: '“Tonificado” es algo de músculo más menos grasa. Entrenar fuerza de cuerpo completo 2–3 días por semana crea el músculo, y caminar y comer suficiente proteína ayudan con lo demás. No se puede quemar grasa de un solo sitio.' },
      plan: [['Leg press', 3, '12–15'], ['Hip thrust', 3, '12'], ['Lat pulldown', 3, '12'], ['Push-up', 3, '8–12'], ['Plank', 3, '30–45', 's']],
      kw: ['tone', 'toned', 'lean', 'slim', 'skinny', 'lose weight', 'lose fat', 'fat loss', 'weight loss', 'fit', 'sculpt', '탄탄', '슬림', '날씬', '다이어트', '살 빼', '체지방', '라인', 'tonific', 'delgad', 'adelgaz', 'bajar de peso', 'perder grasa', 'marcad'] },
    { id: 'backpain', g: 'backpain', s: 'tone', m: ['lowback', 'abs', 'glutemax'], f: 3,
      name: { en: 'Stronger lower back and core', ko: '더 강한 허리와 코어', es: 'Zona lumbar y core más fuertes' },
      why: { en: 'A strong core, lower back and glutes share the load when you lift and sit, which often helps a sore back. Start light and slow. If pain is sharp or spreads down your leg, see a professional first.',
        ko: '코어, 허리, 엉덩이가 강하면 들거나 앉을 때 부담을 나눠서 허리 통증에 도움이 되는 경우가 많아요. 가볍고 천천히 시작하세요. 통증이 날카롭거나 다리로 퍼지면 먼저 전문가에게 확인하세요.',
        es: 'Un core, zona lumbar y glúteos fuertes reparten la carga al levantar y al sentarte, lo que suele ayudar a una espalda adolorida. Empieza ligero y despacio. Si el dolor es agudo o baja por la pierna, consulta primero a un profesional.' },
      plan: [['Bird dog', 3, '8', 'side'], ['Dead bug', 3, '8', 'side'], ['Glute bridge', 3, '12–15'], ['Back extension', 2, '12']],
      kw: ['back pain', 'lower back', 'sore back', 'bad back', 'back hurts', '허리 통증', '허리가 아파', '요통', '허리 강화', 'dolor de espalda', 'lumbar', 'espalda baja'] }
  ];

  // Words that say "keep it lean" or "make it bigger".
  var LEAN = ['not bulky', 'not too bulky', 'no bulk', 'without bulk', 'not big', 'lean', 'tone', 'toned', 'slim', 'skinny', 'defined', 'definition', 'firm', 'tight', 'sculpt',
    'muscle mommy', 'not muscular', '두껍지', '우람', '날씬', '슬림', '탄탄', '마른', '라인', 'sin volumen', 'no voluminos', 'tonific', 'delgad', 'definid', 'firme', 'marcad'];
  var GROW = ['bigger', 'big ', 'grow', 'size', 'mass', 'muscular', 'bulk up', 'bulking', 'thick', 'gain muscle', 'build muscle', '키우', '크게', '굵', '벌크', '근육량',
    'mas grande', 'grande', 'crecer', 'volumen', 'masa'];

  function norm(s) {
    return ' ' + String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[.,!?;:()"“”‘’'\/]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  }
  // Returns { ids: [look ids, best first], lean: bool, grow: bool }.
  function match(text) {
    var t = norm(text);
    var lean = LEAN.some(function (w) { return t.indexOf(w) >= 0; });
    var grow = !lean && GROW.some(function (w) { return t.indexOf(w) >= 0; });
    var score = {};
    LOOKS.forEach(function (L) {
      score[L.id] = L.kw.reduce(function (n, w) {
        // Latin words match from the start of a word, so "arm" won't match "warm".
        var k = norm(w).trim(); if (/^[a-z0-9]/.test(k)) k = ' ' + k;
        return n + (t.indexOf(k) >= 0 ? (w.length > 5 ? 2 : 1) : 0);
      }, 0);
    });
    // Groups with a lean and a grow look share the lean one's words.
    var groups = {};
    LOOKS.forEach(function (L) { (groups[L.g] = groups[L.g] || []).push(L); });
    var out = [];
    Object.keys(groups).forEach(function (g) {
      var list = groups[g], best = Math.max.apply(null, list.map(function (L) { return score[L.id]; }));
      if (!best) return;
      // Lean is the default; "bigger", "grow" etc. pick the grow version.
      var pick = list.filter(function (L) { return score[L.id] === best; })[0];
      if (list.length > 1 && (lean || grow)) pick = list.filter(function (L) { return L.s === (grow ? 'grow' : 'tone'); })[0] || pick;
      out.push([pick.id, best]);
    });
    // "toned all over" only when nothing more specific matched.
    if (out.length > 1) out = out.filter(function (x) { return x[0] !== 'toneall'; });
    out.sort(function (a, b) { return b[1] - a[1]; });
    return { ids: out.map(function (x) { return x[0]; }), lean: lean, grow: grow };
  }

  window.LIFTLOG_LOOKS = {
    list: LOOKS,
    get: function (id) { return LOOKS.filter(function (L) { return L.id === id; })[0] || null; },
    match: match
  };
})();
