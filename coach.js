// Coach: a free, offline Q&A about training. No AI, no internet.
// Each item: q = question, a = short answer lines, in en / ko / es.
// ex = exercises to add to a day, m = muscles to open in Goals.
(function () {
  'use strict';
  window.LIFTLOG_COACH = [
    {
      id: 'size',
      q: { en: 'How many sets and reps to grow muscle?', ko: '근육을 키우려면 몇 세트, 몇 회 해야 하나요?', es: '¿Cuántas series y reps para ganar músculo?' },
      a: {
        en: ['Most sets of 8–12 reps work well, but anything from about 6 to 30 builds muscle if the set is hard.',
          'Stop each set with about 1–3 reps left in you.',
          'Aim for roughly 10–20 hard sets per muscle per week, split over 2 or more days.'],
        ko: ['보통 8–12회가 좋지만, 세트가 충분히 힘들다면 6–30회 범위 모두 근육이 자라요.',
          '한 세트를 끝낼 때 1–3회 정도 더 할 수 있는 여유만 남겨요.',
          '근육 하나당 일주일에 힘든 세트 10–20개 정도를, 2일 이상에 나눠서 해요.'],
        es: ['Las series de 8–12 reps funcionan muy bien, pero de 6 a 30 también hacen crecer el músculo si la serie es dura.',
          'Termina cada serie con 1–3 reps de reserva.',
          'Apunta a unas 10–20 series duras por músculo a la semana, repartidas en 2 o más días.']
      }
    },
    {
      id: 'strength',
      q: { en: 'How do I get stronger?', ko: '힘을 키우려면 어떻게 하나요?', es: '¿Cómo me hago más fuerte?' },
      a: {
        en: ['Lift heavier for fewer reps: 3–6 reps, 3–5 sets.', 'Rest 2–3 minutes between heavy sets.',
          'Practice your main lifts (squat, hip thrust, row, press) 2–3 times a week and add weight slowly.'],
        ko: ['더 무겁게, 적은 횟수로: 3–6회, 3–5세트.', '무거운 세트 사이엔 2–3분 쉬어요.',
          '주요 운동(스쿼트, 힙 쓰러스트, 로우, 프레스)을 일주일에 2–3번 하고 무게를 천천히 올려요.'],
        es: ['Más peso y menos reps: 3–6 reps, 3–5 series.', 'Descansa 2–3 minutos entre series pesadas.',
          'Practica tus ejercicios principales (sentadilla, hip thrust, remo, press) 2–3 veces por semana y sube el peso poco a poco.']
      }
    },
    {
      id: 'tone',
      q: { en: 'What does “toning” really mean?', ko: '“탄탄하게”는 실제로 무슨 뜻인가요?', es: '¿Qué significa realmente “tonificar”?' },
      a: {
        en: ['“Toned” is some muscle plus a bit less body fat over it. There is no special toning rep range.',
          'Train like you would to grow (8–15 reps, close to hard), keep adding weight, and eat enough protein.',
          'You can’t burn fat from one spot by training that spot. Fat loss happens all over, slowly.'],
        ko: ['“탄탄함”은 근육이 조금 있고 그 위의 체지방이 약간 적은 상태예요. 탄탄해지는 특별한 횟수는 없어요.',
          '근육 키울 때처럼(8–15회, 충분히 힘들게) 하고, 무게를 계속 올리고, 단백질을 충분히 먹어요.',
          '특정 부위 운동으로 그 부위 지방만 뺄 수는 없어요. 지방은 몸 전체에서 천천히 빠져요.'],
        es: ['“Tonificado” es tener algo de músculo y un poco menos de grasa encima. No hay un rango de reps especial para tonificar.',
          'Entrena como para ganar músculo (8–15 reps, cerca del fallo), sigue subiendo el peso y come suficiente proteína.',
          'No se quema grasa de una zona entrenando esa zona. La grasa se pierde en todo el cuerpo, poco a poco.']
      }
    },
    {
      id: 'perday',
      q: { en: 'How many exercises per workout?', ko: '하루에 운동 몇 개를 하면 되나요?', es: '¿Cuántos ejercicios por entrenamiento?' },
      a: {
        en: ['4–6 exercises is plenty, about 12–20 hard sets in total.', 'Do the big, heavy moves first while you’re fresh, then smaller ones.',
          'Most good workouts take 45–75 minutes.'],
        ko: ['4–6개면 충분해요. 힘든 세트로 총 12–20세트 정도.', '힘이 있을 때 크고 무거운 운동부터, 그다음 작은 운동을 해요.',
          '좋은 운동은 대부분 45–75분 정도 걸려요.'],
        es: ['Con 4–6 ejercicios basta, unas 12–20 series duras en total.', 'Haz primero los ejercicios grandes y pesados, con energía, y luego los pequeños.',
          'La mayoría de buenos entrenamientos duran 45–75 minutos.']
      }
    },
    {
      id: 'days',
      q: { en: 'How many days a week should I train?', ko: '일주일에 며칠 운동해야 하나요?', es: '¿Cuántos días a la semana debo entrenar?' },
      a: {
        en: ['3–5 days works for most people. Consistency matters more than the exact number.',
          'Try to hit each muscle about twice a week.', 'Easy pick: Upper, Lower, rest, Upper, Lower, plus Core or Cardio on any day.'],
        ko: ['대부분 주 3–5일이면 충분해요. 정확한 횟수보다 꾸준함이 더 중요해요.',
          '근육마다 일주일에 2번 정도 운동하도록 해요.', '쉬운 방법: 상체, 하체, 휴식, 상체, 하체, 그리고 코어나 유산소는 아무 날이나.'],
        es: ['3–5 días funcionan para la mayoría. La constancia importa más que el número exacto.',
          'Intenta trabajar cada músculo unas dos veces por semana.', 'Opción fácil: Tren superior, Tren inferior, descanso, Superior, Inferior, y Core o Cardio cualquier día.']
      }
    },
    {
      id: 'rest',
      q: { en: 'How long should I rest between sets?', ko: '세트 사이에 얼마나 쉬어야 하나요?', es: '¿Cuánto descanso entre series?' },
      a: {
        en: ['Big lifts (squat, hip thrust, deadlift, rows): 2–3 minutes.', 'Most other exercises: 1–2 minutes.',
          'Small moves (raises, curls, abduction): 45–90 seconds is fine.', 'Resting longer usually means more reps, which helps growth.'],
        ko: ['큰 운동(스쿼트, 힙 쓰러스트, 데드리프트, 로우): 2–3분.', '대부분의 다른 운동: 1–2분.',
          '작은 운동(레이즈, 컬, 어브덕션): 45–90초도 괜찮아요.', '충분히 쉬면 보통 더 많은 횟수를 할 수 있어 근육 성장에 좋아요.'],
        es: ['Ejercicios grandes (sentadilla, hip thrust, peso muerto, remos): 2–3 minutos.', 'La mayoría de los demás: 1–2 minutos.',
          'Ejercicios pequeños (elevaciones, curls, abductores): 45–90 segundos está bien.', 'Descansar más suele dar más reps, y eso ayuda a crecer.']
      }
    },
    {
      id: 'overload',
      q: { en: 'How do I keep making progress?', ko: '계속 발전하려면 어떻게 하나요?', es: '¿Cómo sigo progresando?' },
      a: {
        en: ['Progressive overload: do a little more over time.', 'Use a rep range, like 8–12. When you hit 12 on every set, add weight (about 5 lb, or 2–3 lb on small moves) and build back up.',
          'Check the “last time” line in LiftLog and try to beat it by one rep or a little weight.', 'Stuck for 2–3 weeks? Sleep, eat more protein, or swap to a similar exercise.'],
        ko: ['점진적 과부하: 시간이 지나며 조금씩 더 하기.', '8–12회처럼 범위를 정해요. 모든 세트에서 12회가 되면 무게를 올리고(약 5lb, 작은 운동은 2–3lb) 다시 횟수를 늘려요.',
          'LiftLog의 “지난번” 기록을 보고 1회 또는 조금 더 무거운 무게로 이겨 보세요.', '2–3주 정체라면? 잠, 단백질을 챙기거나 비슷한 운동으로 바꿔 봐요.'],
        es: ['Sobrecarga progresiva: hacer un poco más con el tiempo.', 'Usa un rango, como 8–12. Cuando hagas 12 en todas las series, sube el peso (unas 5 lb, o 2–3 lb en ejercicios pequeños) y vuelve a subir reps.',
          'Mira la línea “la última vez” en LiftLog e intenta superarla por una rep o un poco de peso.', '¿Estancada 2–3 semanas? Duerme, come más proteína o cambia a un ejercicio parecido.']
      }
    },
    {
      id: 'glutes',
      q: { en: 'What’s a good plan to grow my glutes?', ko: '엉덩이를 키우는 좋은 계획은?', es: '¿Un buen plan para crecer glúteos?' },
      a: {
        en: ['Train glutes 2–3 times a week, about 12–20 hard sets in total.', 'Each day: 1 heavy hip move (hip thrust or glute bridge), 1 stretch move (Romanian deadlift or Bulgarian split squat), 1 side move (abduction).',
          'Full range, pause and squeeze at the top, add weight over time.', 'Eat enough protein. Muscle needs food to grow.'],
        ko: ['엉덩이는 주 2–3번, 총 12–20세트 정도 힘들게.', '하루 구성: 무거운 힙 운동 1개(힙 쓰러스트나 글루트 브릿지), 늘려 주는 운동 1개(루마니안 데드리프트나 불가리안 스플릿 스쿼트), 옆 엉덩이 운동 1개(어브덕션).',
          '가동범위를 끝까지, 위에서 멈추고 조이고, 무게를 점점 올려요.', '단백질을 충분히 먹어요. 근육은 음식이 있어야 자라요.'],
        es: ['Entrena glúteos 2–3 veces por semana, unas 12–20 series duras en total.', 'Cada día: 1 ejercicio pesado de cadera (hip thrust o puente), 1 de estiramiento (peso muerto rumano o sentadilla búlgara), 1 lateral (abductores).',
          'Recorrido completo, pausa y aprieta arriba, y sube el peso con el tiempo.', 'Come suficiente proteína. El músculo necesita comida para crecer.']
      },
      ex: ['Hip thrust', 'Romanian deadlift', 'Bulgarian split squat', 'Hip abduction machine'], m: ['glutemax']
    },
    {
      id: 'hipdips',
      q: { en: 'Can I get rid of hip dips?', ko: '골반 옆 꺼짐(힙딥)을 없앨 수 있나요?', es: '¿Puedo quitar los hip dips?' },
      a: {
        en: ['Hip dips come mostly from your bone shape, so they can’t fully disappear, and they’re normal.',
          'Building the glute medius and upper glutes can fill out the side and make them softer.',
          'Do side moves 2–3 times a week, 12–20 reps, slow with a pause, and keep training the glute max too.'],
        ko: ['힙딥은 주로 뼈 모양 때문이라 완전히 없어지지는 않아요. 그리고 아주 흔하고 정상이에요.',
          '중둔근과 윗엉덩이를 키우면 옆 라인이 채워져서 덜 들어가 보일 수 있어요.',
          '옆 엉덩이 운동을 주 2–3번, 12–20회, 천천히 멈추면서 하고, 대둔근 운동도 계속해요.'],
        es: ['Los hip dips vienen sobre todo de la forma del hueso, así que no desaparecen del todo, y son normales.',
          'Fortalecer el glúteo medio y la parte alta del glúteo puede rellenar el lateral y suavizarlos.',
          'Haz ejercicios laterales 2–3 veces por semana, 12–20 reps, lentos y con pausa, y sigue entrenando el glúteo mayor.']
      },
      ex: ['Hip abduction machine', 'Cable hip abduction', 'Banded lateral walk', 'Side-lying leg raise'], m: ['glutemed', 'upperglute']
    },
    {
      id: 'shelf',
      q: { en: 'How do I build the upper glute “shelf”?', ko: '윗엉덩이 “선반 라인”은 어떻게 만드나요?', es: '¿Cómo construyo la “repisa” del glúteo superior?' },
      a: {
        en: ['The top of the glutes works most when you push the leg out to the side or back with your hips slightly bent.',
          'Lean forward on the abduction machine, keep kickbacks slow, and on back extensions round your upper back a little and squeeze your glutes to come up.',
          'Pair it with heavy hip thrusts for overall size.'],
        ko: ['엉덩이 윗부분은 골반을 살짝 숙인 상태에서 다리를 옆이나 뒤로 밀 때 가장 많이 써요.',
          '어브덕션 머신에서 상체를 숙이고, 킥백은 천천히, 백 익스텐션은 윗등을 살짝 말고 엉덩이를 조이며 올라와요.',
          '전체 볼륨을 위해 무거운 힙 쓰러스트와 함께 해요.'],
        es: ['La parte alta del glúteo trabaja más cuando empujas la pierna hacia fuera o atrás con la cadera un poco flexionada.',
          'Inclínate hacia delante en la máquina de abductores, haz las patadas lentas y, en las hiperextensiones, redondea un poco la espalda alta y sube apretando el glúteo.',
          'Combínalo con hip thrust pesado para el volumen general.']
      },
      ex: ['Hip abduction machine', 'Cable kickback', 'Back extension', 'Hip thrust'], m: ['upperglute']
    },
    {
      id: 'warmup',
      q: { en: 'How should I warm up?', ko: '워밍업은 어떻게 하나요?', es: '¿Cómo debo calentar?' },
      a: {
        en: ['5 minutes of easy cardio (like the Stairmaster) to get warm.', 'Then 2–3 lighter sets of your first exercise: about half weight × 10, then about 75% × 5.',
          'Long static stretching before lifting isn’t needed. Save it for after if you like.'],
        ko: ['가벼운 유산소 5분(천국의 계단 등)으로 몸을 데워요.', '그다음 첫 운동을 가볍게 2–3세트: 절반 무게로 10회, 75% 정도로 5회.',
          '운동 전에 오래 정적 스트레칭할 필요는 없어요. 원하면 운동 후에 해요.'],
        es: ['5 minutos de cardio suave (como la escaladora) para entrar en calor.', 'Luego 2–3 series ligeras del primer ejercicio: la mitad del peso × 10, después un 75% × 5.',
          'No hace falta estirar mucho rato antes de levantar. Si quieres, hazlo al final.']
      }
    },
    {
      id: 'sore',
      q: { en: 'Is it soreness or an injury?', ko: '근육통인가요, 부상인가요?', es: '¿Es agujetas o una lesión?' },
      a: {
        en: ['Normal soreness: a dull ache in the muscle, often both sides, 1–3 days after, and it eases as you move.',
          'Warning signs: sharp or stabbing pain, pain in a joint, one side only, swelling, or pain that gets worse with weight.',
          'If you notice warning signs, stop that exercise and get it checked by a doctor or physical therapist.'],
        ko: ['정상 근육통: 근육이 뻐근하게 아프고, 보통 양쪽 다, 1–3일 뒤에 오며, 움직이면 나아져요.',
          '주의 신호: 찌르듯 날카로운 통증, 관절 통증, 한쪽만 아픔, 붓기, 무게를 들면 더 심해지는 통증.',
          '주의 신호가 있으면 그 운동을 멈추고 의사나 물리치료사에게 확인받아요.'],
        es: ['Agujetas normales: dolor sordo en el músculo, a menudo en ambos lados, 1–3 días después, y mejora al moverte.',
          'Señales de alarma: dolor agudo o punzante, dolor en una articulación, solo en un lado, hinchazón, o dolor que empeora con peso.',
          'Si notas señales de alarma, deja ese ejercicio y consulta con un médico o fisioterapeuta.']
      }
    },
    {
      id: 'split',
      q: { en: 'What’s a good beginner week?', ko: '초보자에게 좋은 일주일 계획은?', es: '¿Una buena semana para principiantes?' },
      a: {
        en: ['Day 1 Lower: hip thrust, Romanian deadlift, leg press, abduction.', 'Day 2 Upper: lat pulldown, seated row, shoulder press, lateral raise, triceps.',
          'Day 3 rest or Cardio.', 'Day 4 Lower: Bulgarian split squat, glute bridge, leg curl, abduction.', 'Day 5 Upper + Core: row, push-up, face pull, curls, plank.',
          'About 3 sets each. Keep the same plan for 6–8 weeks and add weight as you go.'],
        ko: ['1일 하체: 힙 쓰러스트, 루마니안 데드리프트, 레그 프레스, 어브덕션.', '2일 상체: 랫풀다운, 시티드 로우, 숄더 프레스, 레터럴 레이즈, 삼두.',
          '3일 휴식 또는 유산소.', '4일 하체: 불가리안 스플릿 스쿼트, 글루트 브릿지, 레그 컬, 어브덕션.', '5일 상체 + 코어: 로우, 푸시업, 페이스 풀, 컬, 플랭크.',
          '각 3세트 정도. 같은 계획을 6–8주 유지하며 무게를 올려요.'],
        es: ['Día 1 Inferior: hip thrust, peso muerto rumano, prensa, abductores.', 'Día 2 Superior: jalón al pecho, remo sentado, press de hombros, elevaciones laterales, tríceps.',
          'Día 3 descanso o Cardio.', 'Día 4 Inferior: sentadilla búlgara, puente de glúteos, curl femoral, abductores.', 'Día 5 Superior + Core: remo, flexiones, face pull, curls, plancha.',
          'Unas 3 series de cada uno. Mantén el mismo plan 6–8 semanas y ve subiendo el peso.']
      }
    }
  ];
})();
