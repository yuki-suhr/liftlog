// Cycle & training: plain-language info for each phase of the menstrual cycle,
// what research actually says, and sources. Text only, in en / ko / es.
// The app never forces anything: these are gentle ideas, not rules.
(function () {
  'use strict';
  window.LIFTLOG_CYCLE = {
    // Each phase: name, how you may feel, why, ideas.
    phases: {
      period: {
        sci: { en: 'Menstrual phase', ko: '월경기', es: 'Fase menstrual' },
        name: { en: 'Period', ko: '생리 중', es: 'Regla' },
        feel: {
          en: 'Cramps, tiredness, low energy or a sore lower back are common, mostly on the first 1–2 days. Some people feel fine.',
          ko: '특히 첫 1–2일에 생리통, 피로, 기운 없음, 허리 통증이 흔해요. 괜찮은 사람도 있어요.',
          es: 'Cólicos, cansancio, poca energía o dolor lumbar son comunes, sobre todo los primeros 1–2 días. Hay quien se siente bien.'
        },
        why: {
          en: 'Hormones are at their lowest, and the uterus squeezes to shed its lining. That squeezing is what causes cramps.',
          ko: '호르몬이 가장 낮은 때이고, 자궁이 내막을 내보내려고 수축해요. 이 수축 때문에 생리통이 생겨요.',
          es: 'Las hormonas están en su punto más bajo y el útero se contrae para soltar su capa interna. Esas contracciones causan los cólicos.'
        },
        tips: {
          en: ['Moving often eases cramps. A walk or light session counts.',
            'Rough day? Try an easy day: lighter weight, one less set.',
            'Heat, water and sleep help. Skip any move that hurts.'],
          ko: ['움직이면 생리통이 줄어드는 경우가 많아요. 걷기나 가벼운 운동도 충분해요.',
            '힘든 날이면 쉬운 날로: 무게는 가볍게, 세트는 하나 줄여요.',
            '따뜻하게, 물 충분히, 잘 자기. 아픈 동작은 건너뛰어요.'],
          es: ['Moverte suele aliviar los cólicos. Caminar o una sesión ligera cuenta.',
            '¿Día difícil? Prueba un día suave: menos peso y una serie menos.',
            'Calor, agua y dormir bien ayudan. Sáltate lo que duela.']
        }
      },
      follicular: {
        sci: { en: 'Follicular phase', ko: '난포기', es: 'Fase folicular' },
        name: { en: 'After your period', ko: '생리 후', es: 'Después de la regla' },
        feel: {
          en: 'Energy and mood often pick up.',
          ko: '기운과 기분이 좋아지는 경우가 많아요.',
          es: 'La energía y el ánimo suelen mejorar.'
        },
        why: {
          en: 'Estrogen is rising. On average, studies find strength changes only a tiny bit across the cycle, so train as usual.',
          ko: '에스트로겐이 올라가요. 연구에 따르면 주기에 따른 근력 차이는 평균적으로 아주 작아서, 평소처럼 운동하면 돼요.',
          es: 'El estrógeno sube. En promedio, los estudios ven cambios de fuerza muy pequeños durante el ciclo, así que entrena como siempre.'
        },
        tips: {
          en: ['Feeling good? Go for it, add a little weight if your form is solid.',
            'No need to plan your training around your cycle.'],
          ko: ['컨디션이 좋으면 자세가 안정적일 때 무게를 조금 올려봐요.',
            '주기에 맞춰 운동 계획을 바꿀 필요는 없어요.'],
          es: ['¿Te sientes bien? Adelante, sube un poco el peso si la técnica es buena.',
            'No hace falta planear el entreno según tu ciclo.']
        }
      },
      ovulation: {
        sci: { en: 'Ovulatory phase', ko: '배란기', es: 'Fase ovulatoria' },
        name: { en: 'Around ovulation', ko: '배란기 무렵', es: 'Cerca de la ovulación' },
        feel: {
          en: 'Many feel energetic. Some get a mild twinge on one side of the belly.',
          ko: '기운이 넘친다고 느끼는 사람이 많아요. 아랫배 한쪽이 살짝 찌릿할 수 있어요.',
          es: 'Mucha gente se siente con energía. Algunas notan una molestia leve a un lado del vientre.'
        },
        why: {
          en: 'Estrogen peaks and an egg is released. Some studies suggest joints may be a little looser now, but the evidence is mixed.',
          ko: '에스트로겐이 가장 높고 난자가 나와요. 이때 관절이 조금 느슨해질 수 있다는 연구도 있지만, 근거는 엇갈려요.',
          es: 'El estrógeno llega a su máximo y se libera un óvulo. Algunos estudios sugieren que las articulaciones están algo más laxas, pero la evidencia es mixta.'
        },
        tips: {
          en: ['Train as usual.', 'Warm up well and keep good form, as always.'],
          ko: ['평소처럼 운동해요.', '언제나처럼 워밍업을 충분히 하고 자세를 지켜요.'],
          es: ['Entrena como siempre.', 'Calienta bien y cuida la técnica, como siempre.']
        }
      },
      luteal: {
        sci: { en: 'Luteal phase', ko: '황체기', es: 'Fase lútea' },
        name: { en: 'Second half of your cycle', ko: '주기 후반', es: 'Segunda mitad del ciclo' },
        feel: {
          en: 'You may feel warmer, thirstier or hungrier. Cardio can feel a bit harder.',
          ko: '몸이 더 따뜻하고, 목마르거나 배고플 수 있어요. 유산소가 조금 더 힘들게 느껴질 수 있어요.',
          es: 'Puedes sentir más calor, sed o hambre. El cardio puede costar un poco más.'
        },
        why: {
          en: 'Progesterone rises and nudges body temperature up slightly.',
          ko: '프로게스테론이 올라가면서 체온이 살짝 높아져요.',
          es: 'Sube la progesterona y la temperatura del cuerpo aumenta un poco.'
        },
        tips: {
          en: ['Drink more water, especially on cardio days.', 'Normal training is fine.'],
          ko: ['특히 유산소 하는 날엔 물을 더 마셔요.', '평소대로 운동해도 괜찮아요.'],
          es: ['Bebe más agua, sobre todo en días de cardio.', 'Entrenar normal está bien.']
        }
      },
      pre: {
        sci: { en: 'Late luteal phase', ko: '황체기 후반', es: 'Fase lútea tardía' },
        name: { en: 'Before your period', ko: '생리 전', es: 'Antes de la regla' },
        feel: {
          en: 'Bloating, tiredness, mood dips, sore breasts or poor sleep are common (PMS).',
          ko: '붓기, 피로, 기분 저하, 가슴 통증, 잠을 잘 못 자는 것이 흔해요 (PMS).',
          es: 'Hinchazón, cansancio, bajones de ánimo, pecho sensible o dormir mal son comunes (SPM).'
        },
        why: {
          en: 'Hormones drop quickly before a new cycle starts.',
          ko: '새 주기가 시작되기 전에 호르몬이 빠르게 떨어져요.',
          es: 'Las hormonas bajan rápido antes de empezar un nuevo ciclo.'
        },
        tips: {
          en: ['Moving often lifts mood, even a short session.',
            'Low energy? An easy day is still a good day.',
            'Try to protect your sleep.'],
          ko: ['짧은 운동이라도 기분이 좋아지는 경우가 많아요.',
            '기운이 없으면 쉬운 날도 충분히 좋은 날이에요.',
            '잠을 잘 챙겨요.'],
          es: ['Moverte suele mejorar el ánimo, aunque sea poco.',
            '¿Poca energía? Un día suave también es un buen día.',
            'Intenta cuidar tu sueño.']
        }
      },
      late: {
        sci: { en: 'Late luteal phase', ko: '황체기 후반', es: 'Fase lútea tardía' },
        name: { en: 'Period may be due', ko: '생리 예정일 무렵', es: 'La regla podría llegar' },
        feel: {
          en: 'Your cycle is running longer than your usual. That is common now and then.',
          ko: '평소보다 주기가 길어지고 있어요. 가끔은 흔한 일이에요.',
          es: 'Tu ciclo va más largo de lo habitual. Pasa de vez en cuando.'
        },
        why: {
          en: 'Stress, sleep, travel, illness or eating too little for your training can shift your cycle.',
          ko: '스트레스, 수면, 여행, 아픔, 운동량에 비해 너무 적게 먹는 것 모두 주기를 바꿀 수 있어요.',
          es: 'El estrés, el sueño, los viajes, enfermar o comer poco para lo que entrenas pueden mover tu ciclo.'
        },
        tips: {
          en: ['Tap “Period started” when it comes.',
            'Missing periods for 3 months or more is worth a doctor visit.'],
          ko: ['생리가 시작되면 “생리 시작”을 눌러요.',
            '3개월 이상 생리가 없으면 병원에 가보는 게 좋아요.'],
          es: ['Toca “Empezó la regla” cuando llegue.',
            'Si faltan 3 meses o más, vale la pena ir al médico.']
        }
      }
    },

    // Moon and periods: what studies found.
    moon: {
      en: ['Most likely not. The biggest look, 7.5 million cycles in the Clue app (2019, not peer-reviewed), found period start days spread evenly across the moon’s cycle.',
        'A 2021 study that followed 22 women for years found about a quarter of cycles lined up with the full or new moon for a while. No one stayed in sync for life, and syncing was rarer with more artificial light at night.',
        'The moon’s cycle (29.5 days) is close to a typical menstrual cycle, so starts can line up by chance and then drift apart.'],
      ko: ['대부분은 아니에요. 가장 큰 분석인 Clue 앱의 750만 주기 데이터(2019, 동료 심사 없음)에서는 생리 시작일이 달의 주기 전체에 고르게 퍼져 있었어요.',
        '22명의 여성을 수년간 추적한 2021년 연구에서는 주기의 약 4분의 1이 한동안 보름달이나 초승달과 맞았어요. 평생 계속 맞는 사람은 없었고, 밤에 인공조명이 많을수록 덜 맞았어요.',
        '달의 주기(29.5일)가 보통 생리 주기와 비슷해서, 우연히 맞았다가 다시 어긋날 수 있어요.'],
      es: ['Probablemente no. El análisis más grande, 7,5 millones de ciclos en la app Clue (2019, sin revisión por pares), vio que los inicios de regla se reparten por igual en todo el ciclo lunar.',
        'Un estudio de 2021 que siguió a 22 mujeres durante años vio que cerca de una cuarta parte de los ciclos coincidían con la luna llena o nueva durante un tiempo. Nadie estuvo sincronizada toda la vida, y pasaba menos con más luz artificial de noche.',
        'El ciclo lunar (29,5 días) se parece a un ciclo menstrual típico, así que los inicios pueden coincidir por azar y luego separarse.']
    },
    moonSources: [
      ['Helfrich-Förster et al. (2021), Science Advances: women temporarily synchronize their menstrual cycles with the moon',
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC7840133/'],
      ['Live Science: does the moon affect menstrual cycles? (includes the Clue 7.5 million cycle analysis)',
        'https://www.livescience.com/does-the-moon-affect-menstrual-cycles']
    ],

    // Typical hormone patterns (textbook shapes, not measured).
    hormones: [
      { id: 'e2', color: '#ff7ab6', name: { en: 'Estrogen', ko: '에스트로겐', es: 'Estrógeno' },
        what: { en: 'Rises after your period and peaks just before ovulation. Often linked with feeling more energetic.',
          ko: '생리 후 올라가서 배란 직전에 가장 높아요. 기운이 나는 느낌과 자주 연결돼요.',
          es: 'Sube después de la regla y llega al máximo justo antes de ovular. Suele asociarse a más energía.' } },
      { id: 'p4', color: '#a98bff', name: { en: 'Progesterone', ko: '프로게스테론', es: 'Progesterona' },
        what: { en: 'Rises after ovulation. Can make you warmer, hungrier or sleepier.',
          ko: '배란 후 올라가요. 몸이 따뜻해지거나, 배고프거나 졸릴 수 있어요.',
          es: 'Sube después de ovular. Puede darte más calor, hambre o sueño.' } },
      { id: 't', color: '#ff9f43', name: { en: 'Testosterone', ko: '테스토스테론', es: 'Testosterona' },
        what: { en: 'Present in small amounts, with a gentle rise around ovulation. Plays a part in drive and muscle.',
          ko: '적은 양이 있고, 배란 무렵 살짝 올라가요. 의욕과 근육에 관여해요.',
          es: 'Está en pequeñas cantidades y sube un poco cerca de la ovulación. Influye en el ánimo y el músculo.' } },
      { id: 'lh', color: '#f5c542', name: { en: 'LH', ko: 'LH (황체형성호르몬)', es: 'LH (hormona luteinizante)' },
        what: { en: 'A short surge that triggers ovulation about a day later.',
          ko: '짧게 확 올라가서 약 하루 뒤 배란을 일으켜요.',
          es: 'Un pico corto que provoca la ovulación aproximadamente un día después.' } },
      { id: 'fsh', color: '#4fd1c5', name: { en: 'FSH', ko: 'FSH (난포자극호르몬)', es: 'FSH (hormona foliculoestimulante)' },
        what: { en: 'Helps eggs grow early in the cycle, with a small bump at ovulation.',
          ko: '주기 초반에 난자가 자라도록 돕고, 배란 때 살짝 올라가요.',
          es: 'Ayuda a crecer a los óvulos al inicio del ciclo, con un pequeño pico en la ovulación.' } }
    ],

    // Honest note at the top of the info section.
    limited: {
      en: 'Most sports research has studied men. Research on women, and on conditions like endometriosis and PCOS, is still limited. So LiftLog helps you learn your own patterns. Your body and your doctor know best.',
      ko: '대부분의 운동 연구는 남성을 대상으로 했어요. 여성, 그리고 자궁내막증이나 다낭성 난소 증후군 같은 질환에 대한 연구는 아직 부족해요. 그래서 LiftLog는 나만의 패턴을 알 수 있게 도와줘요. 내 몸과 의사가 가장 잘 알아요.',
      es: 'La mayoría de la investigación deportiva se ha hecho con hombres. La investigación en mujeres, y en afecciones como la endometriosis o el SOP, todavía es limitada. Por eso LiftLog te ayuda a conocer tus propios patrones. Tu cuerpo y tu médico saben más.'
    },

    // Optional conditions. They only change wording and tips.
    // phase: 'none' = don't guess phases, 'guess' = show them but say they may be off.
    conditions: [
      { id: 'endo', phase: 'show',
        name: { en: 'Endometriosis', ko: '자궁내막증', es: 'Endometriosis' },
        note: {
          en: ['Pain can be strong and may not follow your cycle. Your check-ins will show your own pattern.',
            'Gentle movement helps some people. On flare days, rest is a good choice.',
            'Skip moves that cause sharp pain. A pelvic health physio can tailor exercises for you.'],
          ko: ['통증이 심할 수 있고 주기와 상관없이 올 수도 있어요. 체크인으로 나만의 패턴을 볼 수 있어요.',
            '가벼운 움직임이 도움이 되는 사람도 있어요. 통증이 심한 날엔 쉬는 것도 좋은 선택이에요.',
            '찌르는 듯 아픈 동작은 건너뛰어요. 골반 건강 물리치료사가 맞춤 운동을 알려줄 수 있어요.'],
          es: ['El dolor puede ser fuerte y no siempre sigue tu ciclo. Tus registros mostrarán tu propio patrón.',
            'El movimiento suave ayuda a algunas personas. En días de brote, descansar es una buena opción.',
            'Evita lo que cause dolor agudo. Un fisio de suelo pélvico puede adaptar ejercicios para ti.']
        } },
      { id: 'pcos', phase: 'guess',
        name: { en: 'PCOS', ko: '다낭성 난소 증후군', es: 'SOP (ovario poliquístico)' },
        note: {
          en: ['Cycles are often irregular, so phase guesses may be off. Go by your check-ins.',
            'PCOS guidelines recommend regular activity, with strength training on 2 days a week. Any amount helps.'],
          ko: ['주기가 불규칙한 경우가 많아서 단계 예측이 틀릴 수 있어요. 체크인을 기준으로 해요.',
            'PCOS 가이드라인은 꾸준한 활동과 주 2일 근력 운동을 권해요. 조금이라도 도움이 돼요.'],
          es: ['Los ciclos suelen ser irregulares, así que la fase puede no acertar. Guíate por tus registros.',
            'Las guías de SOP recomiendan actividad regular, con fuerza 2 días por semana. Todo suma.']
        } },
      { id: 'pmdd', phase: 'show',
        name: { en: 'PMDD', ko: '월경 전 불쾌장애', es: 'TDPM' },
        note: {
          en: ['Mood can drop hard in the 1–2 weeks before your period. Check-ins help you see it coming.',
            'Movement may lift mood, but any amount counts. Be kind to yourself.',
            'If you feel hopeless or unsafe, contact a doctor or a crisis line right away.'],
          ko: ['생리 전 1–2주 동안 기분이 크게 떨어질 수 있어요. 체크인으로 미리 알 수 있어요.',
            '움직이면 기분이 나아질 수 있지만, 조금만 해도 충분해요. 스스로에게 너그럽게 대해요.',
            '절망적이거나 안전하지 않다고 느껴지면 바로 의사나 위기 상담 전화에 연락해요.'],
          es: ['El ánimo puede caer mucho 1–2 semanas antes de la regla. Los registros te ayudan a verlo venir.',
            'Moverte puede mejorar el ánimo, pero cualquier cantidad cuenta. Sé amable contigo.',
            'Si te sientes sin esperanza o en peligro, contacta a un médico o a una línea de crisis enseguida.']
        } },
      { id: 'irregular', phase: 'guess',
        name: { en: 'Irregular cycles', ko: '불규칙한 주기', es: 'Ciclos irregulares' },
        note: {
          en: ['Phase guesses may not match your body. Go by your check-ins.'],
          ko: ['단계 예측이 내 몸과 다를 수 있어요. 체크인을 기준으로 해요.'],
          es: ['La fase puede no coincidir con tu cuerpo. Guíate por tus registros.']
        } },
      { id: 'peri', phase: 'guess', minAge: 40,
        name: { en: 'Perimenopause', ko: '완경 이행기', es: 'Perimenopausia' },
        note: {
          en: ['Cycles often get shorter, longer or skipped, so phase guesses may be off. Go by your check-ins.',
            'Strength training is one of the best things you can do now: it helps protect your muscles and bones.'],
          ko: ['주기가 짧아지거나 길어지거나 건너뛸 수 있어서 단계 예측이 틀릴 수 있어요. 체크인을 기준으로 해요.',
            '지금 근력 운동은 가장 좋은 선택 중 하나예요. 근육과 뼈를 지키는 데 도움이 돼요.'],
          es: ['Los ciclos suelen acortarse, alargarse o saltarse, así que la fase puede no acertar. Guíate por tus registros.',
            'Entrenar fuerza es de lo mejor que puedes hacer ahora: ayuda a proteger músculos y huesos.']
        } },
      { id: 'bc', phase: 'none',
        name: { en: 'Hormonal birth control', ko: '호르몬 피임', es: 'Anticonceptivo hormonal' },
        note: {
          en: ['The pill, ring, patch, implant or hormonal IUD can change or flatten the natural phases, so LiftLog shows the day count only.'],
          ko: ['피임약, 링, 패치, 임플란트, 호르몬 루프는 자연 주기를 바꾸거나 없앨 수 있어서, LiftLog는 날짜 수만 보여줘요.'],
          es: ['La píldora, el anillo, el parche, el implante o el DIU hormonal pueden cambiar o aplanar las fases naturales, así que LiftLog solo muestra el día.']
        } }
    ],

    // "What research says" section.
    research: {
      en: ['On average, your cycle phase has only a small effect on strength. Most studies find little or no difference.',
        'Planning workouts around your phase (“cycle syncing”) has not been shown to build more strength or muscle.',
        'Everyone is different. How you feel today matters more than the calendar.',
        'Regular exercise can ease period pain for many people.',
        'An easy day or a rest day will not undo your progress.'],
      ko: ['평균적으로 주기 단계가 근력에 미치는 영향은 작아요. 대부분의 연구에서 차이가 거의 없거나 없었어요.',
        '주기에 맞춰 운동을 짜는 것(“사이클 싱킹”)이 근력이나 근육을 더 키운다는 근거는 아직 없어요.',
        '사람마다 달라요. 달력보다 오늘 내 몸이 어떤지가 더 중요해요.',
        '꾸준한 운동은 많은 사람의 생리통을 줄여줄 수 있어요.',
        '쉬운 날이나 쉬는 날이 있다고 지금까지의 노력이 사라지지 않아요.'],
      es: ['En promedio, la fase del ciclo afecta poco a la fuerza. La mayoría de los estudios ven poca o ninguna diferencia.',
        'No se ha demostrado que planear el entreno según la fase (“cycle syncing”) dé más fuerza o músculo.',
        'Cada persona es distinta. Cómo te sientes hoy importa más que el calendario.',
        'El ejercicio regular puede aliviar el dolor de regla en muchas personas.',
        'Un día suave o de descanso no borra tu progreso.']
    },

    // Myth, then fact.
    myths: [
      { m: { en: 'You shouldn’t work out on your period.', ko: '생리 중에는 운동하면 안 된다.', es: 'No debes entrenar con la regla.' },
        f: { en: 'It’s safe, and it may ease cramps. Rest if you need to.', ko: '안전하고, 생리통을 줄여줄 수도 있어요. 필요하면 쉬어요.', es: 'Es seguro y puede aliviar los cólicos. Descansa si lo necesitas.' } },
      { m: { en: 'You’re much weaker on your period.', ko: '생리 중에는 힘이 훨씬 약하다.', es: 'Con la regla eres mucho más débil.' },
        f: { en: 'On average the difference is tiny. Feeling worse is real, though, and that’s okay.', ko: '평균적인 차이는 아주 작아요. 그래도 컨디션이 나쁜 건 진짜이고, 괜찮아요.', es: 'En promedio la diferencia es mínima. Aun así, sentirte peor es real, y está bien.' } },
      { m: { en: 'Only lift heavy in certain phases.', ko: '특정 시기에만 무겁게 들어야 한다.', es: 'Solo levanta pesado en ciertas fases.' },
        f: { en: 'Research doesn’t support strict phase-based plans. Train by how you feel.', ko: '엄격한 주기별 계획을 뒷받침하는 연구는 없어요. 몸 상태에 맞춰 운동해요.', es: 'La ciencia no respalda planes estrictos por fase. Entrena según cómo te sientas.' } }
    ],

    // When to see a doctor.
    doctor: {
      en: ['Pain that stops you doing normal things, or doesn’t ease with painkillers.',
        'Very heavy bleeding (soaking a pad or tampon every 1–2 hours), or feeling dizzy or faint.',
        'Periods that stop for 3 months or more when you’re not pregnant, especially if you train hard or eat little.',
        'Sudden, severe pain in your lower belly, or pain with a fever.'],
      ko: ['일상생활을 못 할 만큼 아프거나, 진통제를 먹어도 나아지지 않을 때.',
        '생리량이 아주 많거나(1–2시간마다 패드나 탐폰이 다 젖음), 어지럽거나 쓰러질 것 같을 때.',
        '임신이 아닌데 3개월 이상 생리가 없을 때, 특히 운동을 많이 하거나 적게 먹을 때.',
        '아랫배가 갑자기 심하게 아프거나, 열과 함께 아플 때.'],
      es: ['Dolor que no te deja hacer tu vida normal o que no se calma con analgésicos.',
        'Sangrado muy abundante (empapar una toalla o tampón cada 1–2 horas), o mareo o sensación de desmayo.',
        'Si la regla desaparece 3 meses o más sin embarazo, sobre todo si entrenas mucho o comes poco.',
        'Dolor fuerte y repentino en el bajo vientre, o dolor con fiebre.']
    },

    // Sleep: what research says (CDC; sex-difference studies).
    sleep: {
      en: ['Most adults need 7 or more hours a night; 7–9 is the usual range.',
        'Studies find women sleep about 20 minutes longer than men on average. There’s no good evidence that women need 1–2 extra hours, and needs differ from person to person.',
        'Sleep is often worse in the days before and during a period.',
        'Women are more likely to have insomnia. See a doctor if poor sleep lasts 3 months or more, or you’re very sleepy in the day.'],
      ko: ['대부분의 성인은 하루 7시간 이상 자야 해요. 보통 7–9시간이에요.',
        '연구에서 여성은 남성보다 평균 20분 정도 더 자요. 여성에게 1–2시간이 더 필요하다는 근거는 없고, 사람마다 달라요.',
        '생리 전과 생리 중에는 잠을 설치는 경우가 많아요.',
        '여성은 불면증이 더 흔해요. 잠을 못 자는 게 3개월 이상 계속되거나 낮에 많이 졸리면 진료를 받아요.'],
      es: ['La mayoría de los adultos necesita 7 horas o más por noche; lo habitual es 7–9.',
        'Los estudios muestran que las mujeres duermen unos 20 minutos más que los hombres en promedio. No hay buena evidencia de que necesiten 1–2 horas más, y cada persona es distinta.',
        'El sueño suele empeorar los días antes y durante la regla.',
        'El insomnio es más común en mujeres. Consulta si duermes mal 3 meses o más, o tienes mucho sueño de día.']
    },

    sources: [
      ['McNulty et al. (2020), Sports Medicine: menstrual cycle phase and exercise performance, meta-analysis',
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC7497427/'],
      ['Colenso-Semple et al. (2023), Frontiers in Sports and Active Living: cycle phase and strength training, umbrella review',
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC10076834/'],
      ['Armour et al. (2019), Cochrane Review: exercise for period pain',
        'https://www.cochrane.org/CD004142/MENSTR_exercise-for-dysmenorrhoea'],
      ['Mountjoy et al. (2023), British Journal of Sports Medicine: IOC consensus on low energy (REDs)',
        'https://pubmed.ncbi.nlm.nih.gov/37752011/'],
      ['Teede et al. (2023), Journal of Clinical Endocrinology & Metabolism: International PCOS guideline',
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC10505534/'],
      ['NewYork-Presbyterian: period pain, what’s normal and when to see a doctor',
        'https://www.nyp.org/healthmatters/menstrual-pain-whats-normal-and-when-to-see-a-doctor'],
      ['CDC: About sleep (how much sleep adults need)',
        'https://www.cdc.gov/sleep/about/index.html'],
      ['RNZ / The Conversation: Do women really need more sleep than men?',
        'https://www.rnz.co.nz/life/wellbeing/do-women-really-need-more-sleep-than-men']
    ]
    ,
    // Short, well-supported ideas per logged symptom (en/ko/es).
    symTips: {
      cramps: {
        en: ['Heat on your lower belly or back (a heating pad works about as well as pain pills for many people).', 'Light movement or stretching often eases cramps.', 'Ibuprofen or naproxen works best taken at the first sign of pain. Follow the label.'],
        ko: ['아랫배나 허리에 찜질하기 (많은 사람에게 진통제만큼 효과가 있어요).', '가벼운 움직임이나 스트레칭이 생리통을 덜어줄 때가 많아요.', '이부프로펜이나 나프록센은 통증이 시작될 때 먹는 게 가장 좋아요. 설명서를 따르세요.'],
        es: ['Calor en el vientre o la espalda baja (a muchas les funciona casi como un analgésico).', 'Moverte un poco o estirar suele aliviar los cólicos.', 'El ibuprofeno o naproxeno funciona mejor al primer dolor. Sigue la etiqueta.']
      },
      bloating: {
        en: ['Cut back on salty and very processed food for a few days.', 'Drink water and keep moving; a short walk helps gas pass.'],
        ko: ['며칠 동안 짠 음식과 가공식품을 줄여보세요.', '물을 마시고 몸을 움직이세요. 짧은 산책이 가스 배출에 도움이 돼요.'],
        es: ['Reduce la sal y la comida muy procesada unos días.', 'Toma agua y muévete; una caminata corta ayuda con los gases.']
      },
      headache: {
        en: ['Drink water, eat regular meals and keep your sleep steady.', 'Rest in a dark, quiet room; a cold pack on your forehead may help.', 'Ibuprofen or acetaminophen can help. Follow the label.'],
        ko: ['물을 마시고, 식사를 거르지 말고, 수면 시간을 일정하게 지켜요.', '어둡고 조용한 곳에서 쉬어요. 이마에 냉찜질도 도움이 될 수 있어요.', '이부프로펜이나 아세트아미노펜이 도움이 될 수 있어요. 설명서를 따르세요.'],
        es: ['Toma agua, come a tus horas y duerme a horario estable.', 'Descansa en un lugar oscuro y tranquilo; frío en la frente puede ayudar.', 'El ibuprofeno o el paracetamol pueden ayudar. Sigue la etiqueta.']
      },
      fatigue: {
        en: ['An easy day is fine: lighter weights, fewer sets, or a walk.', 'Heavy periods can lower iron. Iron-rich foods help (meat, beans, spinach with vitamin C).'],
        ko: ['가볍게 하는 날도 괜찮아요: 무게나 세트를 줄이거나 산책하기.', '생리량이 많으면 철분이 부족해질 수 있어요. 철분이 많은 음식이 도움이 돼요 (고기, 콩, 비타민 C와 함께 시금치).'],
        es: ['Un día suave está bien: menos peso, menos series o una caminata.', 'Las reglas abundantes pueden bajar el hierro. Ayudan los alimentos con hierro (carne, legumbres, espinaca con vitamina C).']
      },
      cravings: {
        en: ['Eat regular meals with protein and fiber to keep hunger steady.', 'A small treat is fine; your body may really need a bit more energy before your period.'],
        ko: ['단백질과 섬유질이 있는 식사를 규칙적으로 하면 허기가 덜해요.', '간식 조금은 괜찮아요. 생리 전에는 몸이 에너지를 조금 더 필요로 할 수 있어요.'],
        es: ['Comidas regulares con proteína y fibra mantienen el hambre estable.', 'Un antojo pequeño está bien; antes de la regla tu cuerpo puede necesitar algo más de energía.']
      },
      acne: {
        en: ['Wash gently twice a day and after sweaty workouts; don’t scrub or pick.', 'Over-the-counter benzoyl peroxide or adapalene can help.'],
        ko: ['하루 두 번, 그리고 땀 흘린 운동 후에 부드럽게 세안하세요. 문지르거나 짜지 마세요.', '일반의약품 벤조일퍼옥사이드나 아다팔렌이 도움이 될 수 있어요.'],
        es: ['Lávate con suavidad dos veces al día y después de entrenar; no frotes ni aprietes.', 'El peróxido de benzoilo o el adapaleno sin receta pueden ayudar.']
      },
      back: {
        en: ['Heat on your lower back and gentle stretches (cat-cow, child’s pose).', 'Go lighter on deadlifts and heavy squats if it hurts.'],
        ko: ['허리에 찜질하고 가벼운 스트레칭 (고양이-소 자세, 아기 자세).', '아프면 데드리프트와 무거운 스쿼트는 가볍게 하세요.'],
        es: ['Calor en la espalda baja y estiramientos suaves (gato-vaca, postura del niño).', 'Baja el peso en peso muerto y sentadilla pesada si duele.']
      },
      breasts: {
        en: ['Wear a supportive sports bra, also during sleep if it helps.', 'Less caffeine may help some people.'],
        ko: ['잘 받쳐주는 스포츠 브라를 입으세요. 도움이 되면 잘 때도요.', '카페인을 줄이면 나아지는 사람도 있어요.'],
        es: ['Usa un sujetador deportivo firme, también para dormir si ayuda.', 'Menos cafeína puede ayudar a algunas personas.']
      },
      nausea: {
        en: ['Small, plain meals and sips of water.', 'Ginger (tea or candy) has some evidence for nausea.'],
        ko: ['양이 적고 담백한 식사, 물을 조금씩 자주.', '생강 (차나 사탕)이 메스꺼움에 효과가 있다는 근거가 있어요.'],
        es: ['Comidas pequeñas y sencillas, y sorbos de agua.', 'El jengibre (té o caramelo) tiene algo de evidencia para las náuseas.']
      },
      sleep: {
        en: ['Keep a cool, dark room and the same bedtime.', 'Skip caffeine after lunch; a warm shower before bed can help.'],
        ko: ['방을 시원하고 어둡게, 잠드는 시간을 일정하게.', '점심 이후 카페인은 피하고, 자기 전 따뜻한 샤워가 도움이 될 수 있어요.'],
        es: ['Cuarto fresco y oscuro, y la misma hora para dormir.', 'Evita la cafeína después del almuerzo; una ducha tibia antes de dormir ayuda.']
      }
    },
    symDoctor: {
      en: 'See a doctor if pain stops you from normal life, pain pills don’t help, you soak a pad or tampon every 1–2 hours, or something feels new or very different.',
      ko: '통증 때문에 일상생활이 힘들거나, 진통제가 듣지 않거나, 1–2시간마다 패드나 탐폰이 흠뻑 젖거나, 새롭거나 많이 다른 증상이 있으면 병원에 가보세요.',
      es: 'Ve al médico si el dolor te impide hacer tu vida, los analgésicos no ayudan, empapas una toalla o tampón cada 1–2 horas, o algo se siente nuevo o muy distinto.'
    }

  };
})();
