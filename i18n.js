// Translations: Korean (ko) and Spanish (es). English is the default and the key.
// Exercise names are saved in English so "Last time" and Progress work in any language.
(function () {
  'use strict';

  var LANGS = [['en', 'English'], ['ko', '한국어'], ['es', 'Español']];

  // App text. Key = the English text. {0}, {1} = values filled in.
  var UI = {
    ko: {
      'Upper body': '상체', 'Lower body': '하체', 'Core': '코어',
      'Upper': '상체', 'Lower': '하체',
      'Black': '블랙', 'Charcoal': '차콜', 'Midnight': '미드나잇',
      'Progress': '성장 기록', 'Weights over time': '무게 변화',
      'Goals': '목표', 'Suggested exercises': '추천 운동',
      'History': '운동 기록',
      'No workouts yet. Tap a button above to start.': '아직 운동 기록이 없어요. 위 버튼을 눌러 시작해 보세요.',
      'Cardio': '유산소', '{0} min': '{0}분', 'Nothing logged yet': '아직 기록 없음',
      'Save backup': '백업 저장', 'Load backup': '백업 불러오기', 'Colors': '색상', 'Language': '언어',
      'Your data is saved on this phone only.': '데이터는 이 휴대폰에만 저장돼요.',
      'Replace everything on this phone with this backup?': '이 휴대폰의 모든 데이터를 이 백업으로 바꿀까요?',
      'That file is not a LiftLog backup.': '이 파일은 LiftLog 백업이 아니에요.',
      'Date': '날짜', 'Add exercise': '운동 추가', 'Add': '추가',
      'Delete this workout': '이 운동 삭제', 'Delete this workout?': '이 운동을 삭제할까요?',
      '+ Add cardio warm-up': '+ 유산소 워밍업 추가', 'Cardio warm-up': '유산소 워밍업',
      'Remove cardio': '유산소 빼기', 'Cardio machine': '유산소 기구', 'Minutes': '분', 'min': '분',
      '+{0}% over last time ({1}). Go up slowly.': '지난번({1})보다 {0}% 무거워요. 천천히 올리세요.',
      'Reps, set {0}': '{0}세트 횟수', 'Weight, set {0}': '{0}세트 무게',
      'Did set {0} again': '{0}세트 한 번 더', 'Remove set': '세트 삭제',
      'Move up': '위로', 'Move down': '아래로', 'Remove exercise': '운동 빼기',
      'Remove {0}?': '{0} 운동을 뺄까요?',
      'Last time ({0}): {1}': '지난번 {0}: {1}',
      'First time. Fill in each set.': '첫 기록이에요. 세트마다 입력하세요.',
      'Reps': '횟수', 'Weight ({0})': '무게 ({0})', '+ Add set': '+ 세트 추가',
      'Log a workout and your progress shows up here.': '운동을 기록하면 여기에 성장 기록이 나타나요.',
      '1 day': '1일', '{0} days': '{0}일',
      'Nothing logged for this exercise yet.': '이 운동은 아직 기록이 없어요.',
      'Now': '현재', 'Best': '최고', 'Change': '변화',
      'Heaviest set each day': '날짜별 최고 무게', 'By date': '날짜별',
      'Heaviest set per day, from {0} to {1}': '날짜별 최고 무게, {0}에서 {1}까지',
      'Pick what you want to work on.': '집중하고 싶은 목표를 골라 보세요.',
      'Tap a goal above to see suggested exercises.': '위에서 목표를 누르면 추천 운동이 나와요.',
      'Less ▴': '접기 ▴', 'More info ▾': '자세히 ▾',
      'Add {0} to {1} day': '{1} 운동 날에 {0} 추가',
      'Added exercises show up in your next workout of that day. Remove any you don’t like with ×.':
        '추가한 운동은 다음 같은 운동 날에 나타나요. 마음에 안 들면 ×로 빼면 돼요.',
      'Set up': '자세 잡기', 'Feet': '발 위치', 'Feel it': '자극 부위', 'Tips': '팁', 'Avoid': '이건 피하세요',
      'Background': '배경', 'Reset to original colors': '원래 색상으로 되돌리기', '{0} color {1}': '{0} 색상 {1}',
      'Back': '뒤로', 'Change weight unit': '무게 단위 바꾸기',
      'Pick a language. Your saved workouts stay the same.': '언어를 골라 주세요. 저장된 운동 기록은 그대로예요.'
    },
    es: {
      'Upper body': 'Tren superior', 'Lower body': 'Tren inferior', 'Core': 'Core',
      'Upper': 'Superior', 'Lower': 'Inferior',
      'Black': 'Negro', 'Charcoal': 'Carbón', 'Midnight': 'Medianoche',
      'Progress': 'Progreso', 'Weights over time': 'Cómo suben tus pesos',
      'Goals': 'Objetivos', 'Suggested exercises': 'Ejercicios sugeridos',
      'History': 'Historial',
      'No workouts yet. Tap a button above to start.': 'Aún no hay entrenamientos. Toca un botón de arriba para empezar.',
      'Cardio': 'Cardio', '{0} min': '{0} min', 'Nothing logged yet': 'Nada registrado aún',
      'Save backup': 'Guardar copia', 'Load backup': 'Cargar copia', 'Colors': 'Colores', 'Language': 'Idioma',
      'Your data is saved on this phone only.': 'Tus datos se guardan solo en este teléfono.',
      'Replace everything on this phone with this backup?': '¿Reemplazar todo lo de este teléfono con esta copia?',
      'That file is not a LiftLog backup.': 'Ese archivo no es una copia de LiftLog.',
      'Date': 'Fecha', 'Add exercise': 'Añadir ejercicio', 'Add': 'Añadir',
      'Delete this workout': 'Borrar este entrenamiento', 'Delete this workout?': '¿Borrar este entrenamiento?',
      '+ Add cardio warm-up': '+ Añadir calentamiento de cardio', 'Cardio warm-up': 'Calentamiento de cardio',
      'Remove cardio': 'Quitar cardio', 'Cardio machine': 'Máquina de cardio', 'Minutes': 'Minutos', 'min': 'min',
      '+{0}% over last time ({1}). Go up slowly.': '+{0}% más que la última vez ({1}). Sube poco a poco.',
      'Reps, set {0}': 'Repeticiones, serie {0}', 'Weight, set {0}': 'Peso, serie {0}',
      'Did set {0} again': 'Repetir serie {0}', 'Remove set': 'Quitar serie',
      'Move up': 'Subir', 'Move down': 'Bajar', 'Remove exercise': 'Quitar ejercicio',
      'Remove {0}?': '¿Quitar {0}?',
      'Last time ({0}): {1}': 'La última vez ({0}): {1}',
      'First time. Fill in each set.': 'Primera vez. Completa cada serie.',
      'Reps': 'Reps', 'Weight ({0})': 'Peso ({0})', '+ Add set': '+ Añadir serie',
      'Log a workout and your progress shows up here.': 'Registra un entrenamiento y aquí verás tu progreso.',
      '1 day': '1 día', '{0} days': '{0} días',
      'Nothing logged for this exercise yet.': 'Aún no hay registros de este ejercicio.',
      'Now': 'Ahora', 'Best': 'Mejor', 'Change': 'Cambio',
      'Heaviest set each day': 'Serie más pesada de cada día', 'By date': 'Por fecha',
      'Heaviest set per day, from {0} to {1}': 'Serie más pesada por día, de {0} a {1}',
      'Pick what you want to work on.': 'Elige en qué quieres trabajar.',
      'Tap a goal above to see suggested exercises.': 'Toca un objetivo arriba para ver ejercicios sugeridos.',
      'Less ▴': 'Menos ▴', 'More info ▾': 'Más info ▾',
      'Add {0} to {1} day': 'Añadir {0} al día de {1}',
      'Added exercises show up in your next workout of that day. Remove any you don’t like with ×.':
        'Los ejercicios que añadas aparecen en tu próximo entrenamiento de ese día. Quita los que no te gusten con ×.',
      'Set up': 'Posición', 'Feet': 'Pies', 'Feel it': 'Dónde lo sientes', 'Tips': 'Consejos', 'Avoid': 'Evita',
      'Background': 'Fondo', 'Reset to original colors': 'Volver a los colores originales', '{0} color {1}': '{0}, color {1}',
      'Back': 'Atrás', 'Change weight unit': 'Cambiar unidad de peso',
      'Pick a language. Your saved workouts stay the same.': 'Elige un idioma. Tus entrenamientos guardados no cambian.'
    }
  };

  // Exercise names: English -> [Korean, Spanish]. Names you type yourself stay as you typed them.
  var EX = {
    'Bench press': ['벤치 프레스', 'Press de banca'],
    'Incline dumbbell press': ['인클라인 덤벨 프레스', 'Press inclinado con mancuernas'],
    'Shoulder press': ['숄더 프레스', 'Press de hombros'],
    'Lat pulldown': ['랫풀다운', 'Jalón al pecho'],
    'Seated row': ['시티드 로우', 'Remo sentado'],
    'Pull-up': ['풀업', 'Dominadas'],
    'Bicep curl': ['바이셉 컬', 'Curl de bíceps'],
    'Tricep pushdown': ['트라이셉 푸시다운', 'Extensión de tríceps en polea'],
    'Lateral raise': ['사이드 레터럴 레이즈', 'Elevaciones laterales'],
    'Glute bridge': ['글루트 브릿지', 'Puente de glúteos'],
    'Squat': ['스쿼트', 'Sentadilla'],
    'Leg press': ['레그 프레스', 'Prensa de piernas'],
    'Romanian deadlift': ['루마니안 데드리프트', 'Peso muerto rumano'],
    'Deadlift': ['데드리프트', 'Peso muerto'],
    'Lunge': ['런지', 'Zancadas'],
    'Leg curl': ['레그 컬', 'Curl femoral'],
    'Leg extension': ['레그 익스텐션', 'Extensión de cuádriceps'],
    'Hip thrust': ['힙 쓰러스트', 'Hip thrust'],
    'Calf raise': ['카프 레이즈', 'Elevación de talones'],
    'Plank': ['플랭크', 'Plancha'],
    'Dead bug': ['데드버그', 'Dead bug'],
    'Cable crunch': ['케이블 크런치', 'Crunch en polea'],
    'Hanging knee raise': ['행잉 니 레이즈', 'Elevación de rodillas colgado'],
    'Russian twist': ['러시안 트위스트', 'Giro ruso'],
    'Single-arm dumbbell row': ['원암 덤벨 로우', 'Remo con mancuerna a una mano'],
    'Face pull': ['페이스 풀', 'Face pull'],
    'Assisted pull-up': ['어시스트 풀업', 'Dominadas asistidas'],
    'Back extension': ['백 익스텐션', 'Hiperextensiones'],
    'Bulgarian split squat': ['불가리안 스플릿 스쿼트', 'Sentadilla búlgara'],
    'Cable kickback': ['케이블 킥백', 'Patada de glúteo en polea'],
    'Step-up': ['스텝업', 'Subida al cajón'],
    'Hip abduction machine': ['힙 어브덕션 머신', 'Máquina de abductores'],
    'Cable hip abduction': ['케이블 힙 어브덕션', 'Abducción de cadera en polea'],
    'Banded lateral walk': ['밴드 사이드 워크', 'Paso lateral con banda'],
    'Side-lying leg raise': ['사이드 라잉 레그 레이즈', 'Elevación lateral de pierna de lado'],
    'Clamshell': ['클램쉘', 'Almeja (clamshell)'],
    'Curtsy lunge': ['커츠시 런지', 'Zancada cruzada'],
    'Rear delt fly': ['리어 델트 플라이', 'Pájaros (deltoide posterior)'],
    'Overhead tricep extension': ['오버헤드 트라이셉 익스텐션', 'Extensión de tríceps sobre la cabeza'],
    'Side plank': ['사이드 플랭크', 'Plancha lateral'],
    'Bird dog': ['버드독', 'Bird dog'],
    'Reverse crunch': ['리버스 크런치', 'Crunch inverso'],
    'Stairmaster': ['천국의 계단', 'Escaladora']
  };

  // Goals: id -> { ko: [name, note], es: [name, note] }
  var GOALS = {
    back: {
      ko: ['탄탄한 등', '당기는 운동은 탄탄하고 선명한 등과 바른 자세를 만들어 줘요.'],
      es: ['Espalda tonificada', 'Los ejercicios de tirón construyen una espalda fuerte y definida, y mejoran la postura.'] },
    glutes: {
      ko: ['힙업', '무게를 실은 힙 운동을 끝까지 꽉 조여 주는 게 엉덩이를 키우는 데 가장 좋아요.'],
      es: ['Glúteos más grandes', 'Los ejercicios de cadera con peso, apretando bien arriba, son los que más hacen crecer los glúteos.'] },
    side: {
      ko: ['옆 엉덩이 (골반 라인)', '중둔근을 키우면 골반 옆이 둥글게 채워져요. 골반 모양은 뼈 구조 영향도 있으니 더 강해지는 데 집중해요.'],
      es: ['Glúteo lateral (hip dips)', 'Trabajar el glúteo medio da más volumen al lateral de la cadera. La forma de la cadera depende en parte de los huesos, así que enfócate en ganar fuerza.'] },
    shoulders: {
      ko: ['어깨', '동그란 어깨와 균형 잡힌 상체를 위해.'],
      es: ['Hombros', 'Hombros redondeados y un tren superior equilibrado.'] },
    arms: {
      ko: ['탄탄한 팔', '이두와 삼두를 함께 키워서 선명한 팔 라인을 만들어요.'],
      es: ['Brazos tonificados', 'Bíceps y tríceps juntos para unos brazos definidos.'] },
    legs: {
      ko: ['튼튼한 하체', '전체 근력을 키우는 큰 하체 운동이에요.'],
      es: ['Piernas fuertes', 'Ejercicios grandes de pierna para ganar fuerza en general.'] },
    core: {
      ko: ['코어', '코어가 강하면 모든 운동이 쉬워지고 허리도 보호돼요.'],
      es: ['Core', 'Un core fuerte te ayuda en todos los ejercicios y protege tu espalda.'] }
  };

  // Short one-line hint shown in Goals: exercise -> [Korean, Spanish]
  var HINT = {
    'Lat pulldown': ['바를 윗가슴까지, 팔꿈치는 아래로.', 'Lleva la barra a la parte alta del pecho, codos hacia abajo.'],
    'Seated row': ['견갑골을 모아서 꽉 조여 주세요.', 'Junta bien las escápulas.'],
    'Single-arm dumbbell row': ['한쪽 무릎은 벤치에, 골반 쪽으로 당겨요.', 'Una rodilla en el banco, tira hacia la cadera.'],
    'Face pull': ['로프를 얼굴 쪽으로, 팔꿈치는 높게. 자세 교정에 좋아요.', 'Cuerda hacia la cara, codos altos. Genial para la postura.'],
    'Assisted pull-up': ['머신이나 밴드의 도움을 받고, 내려올 땐 천천히.', 'Usa la máquina o una banda, y baja despacio.'],
    'Back extension': ['골반을 접었다 펴고, 위에서 엉덩이를 조여요.', 'Dobla desde la cadera y aprieta los glúteos arriba.'],
    'Hip thrust': ['등은 벤치에 대고 뒤꿈치로 밀어요. 위에서 잠깐 멈추기.', 'Espalda en el banco, empuja con los talones y haz una pausa arriba.'],
    'Glute bridge': ['바닥에서 하는 힙 쓰러스트예요.', 'Como el hip thrust, pero desde el suelo.'],
    'Romanian deadlift': ['무릎은 살짝 굽히고 엉덩이를 뒤로 빼며 늘어나는 느낌을.', 'Rodillas suaves, cadera atrás y siente el estiramiento.'],
    'Bulgarian split squat': ['뒷발은 벤치에, 상체는 살짝 앞으로.', 'Pie de atrás en el banco, inclínate un poco hacia delante.'],
    'Cable kickback': ['뒤쪽 위로 차 올리고, 끝에서 꽉 조여요.', 'Patea hacia atrás y arriba, y aprieta al final.'],
    'Step-up': ['앞발 뒤꿈치로 밀고 올라가요.', 'Empuja con el talón del pie de delante.'],
    'Hip abduction machine': ['상체를 살짝 숙이면 위쪽 엉덩이에 더 자극이 와요.', 'Inclínate un poco hacia delante para trabajar la parte alta del glúteo.'],
    'Cable hip abduction': ['옆으로 서서 다리를 천천히 바깥으로.', 'De lado a la máquina, sube la pierna hacia fuera despacio.'],
    'Banded lateral walk': ['밴드는 무릎 위에, 자세는 낮게, 보폭은 작게.', 'Banda sobre las rodillas, quédate abajo y da pasos cortos.'],
    'Side-lying leg raise': ['발끝은 살짝 아래로, 천천히 올렸다 내려요.', 'Puntas un poco hacia abajo, sube y baja despacio.'],
    'Clamshell': ['밴드는 무릎 위에, 골반이 뒤로 넘어가지 않게 벌려요.', 'Banda sobre las rodillas, abre sin girar la cadera hacia atrás.'],
    'Curtsy lunge': ['뒤로 대각선으로 디디고, 가슴은 펴요.', 'Paso atrás y cruzado, pecho arriba.'],
    'Shoulder press': ['허리를 꺾지 말고 위로 밀어 올려요.', 'Empuja hacia arriba sin arquear la espalda.'],
    'Lateral raise': ['가벼운 무게로 어깨 높이까지만.', 'Poco peso, sube hasta la altura de los hombros.'],
    'Rear delt fly': ['머신이나 숙인 자세로, 팔꿈치가 먼저 움직여요.', 'En máquina o con el torso inclinado, guía con los codos.'],
    'Bicep curl': ['팔꿈치는 옆구리에 고정.', 'Codos quietos a los lados.'],
    'Tricep pushdown': ['팔꿈치는 몸에 붙이고 끝까지 펴요.', 'Codos pegados, estira del todo.'],
    'Overhead tricep extension': ['머리 뒤로 천천히 내려요.', 'Baja despacio por detrás de la cabeza.'],
    'Squat': ['의자에 앉듯 뒤로 내려가고, 가슴은 펴요.', 'Siéntate hacia atrás y abajo, pecho arriba.'],
    'Leg press': ['발을 발판 위쪽에 두면 엉덩이에 더 자극이 와요.', 'Con los pies más arriba en la plataforma trabajas más el glúteo.'],
    'Leg curl': ['돌아올 땐 천천히.', 'Despacio al volver.'],
    'Calf raise': ['맨 위와 맨 아래에서 잠깐 멈춰요.', 'Pausa arriba y abajo.'],
    'Plank': ['횟수 칸에 초를 적고, 무게는 0.', 'Anota los segundos como reps, peso 0.'],
    'Side plank': ['골반은 높게, 몸은 일직선. 초로 기록해요.', 'Cadera alta, cuerpo recto. Anota los segundos.'],
    'Dead bug': ['허리는 바닥에 붙인 채로.', 'Zona lumbar pegada al suelo.'],
    'Bird dog': ['반대쪽 팔다리를 뻗고, 등은 평평하게.', 'Brazo y pierna contrarios, espalda plana.'],
    'Cable crunch': ['등을 둥글게 말면서 아래로.', 'Enróllate hacia abajo, redondeando la espalda.'],
    'Hanging knee raise': ['반동 없이 무릎을 올려요.', 'Sube las rodillas sin balancearte.'],
    'Reverse crunch': ['골반을 가슴 쪽으로 말아 올려요.', 'Sube la cadera hacia el pecho.']
  };

  window.LIFTLOG_I18N = { langs: LANGS, ui: UI, ex: EX, goals: GOALS, hint: HINT, guide: {} };
})();
