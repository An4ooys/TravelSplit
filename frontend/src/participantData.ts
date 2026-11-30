// Fixtures and coordinates ported from the participant prototype.
export const participantSeed = {
  "trips": [
    {
      "id": "altai",
      "name": {
        "ru": "Алтай",
        "en": "Altai"
      },
      "country": {
        "ru": "Россия",
        "en": "Russia"
      },
      "start": "2027-06-14",
      "end": "2027-06-20",
      "status": "planned",
      "image": "mountains",
      "notes": {
        "ru": "Неделя среди гор, озёр и больших планов. Встретим рассвет у Катуни и проедем по Чуйскому тракту.",
        "en": "A week of mountains, lakes and big plans. Sunrise by the Katun River and a road trip along the Chuya Highway."
      }
    },
    {
      "id": "italy",
      "name": {
        "ru": "Итальянское лето",
        "en": "Italian summer"
      },
      "country": {
        "ru": "Италия",
        "en": "Italy"
      },
      "start": "2027-07-08",
      "end": "2027-07-15",
      "status": "planned",
      "image": "italy",
      "notes": {
        "ru": "Медленные утра, морской воздух и маленькие города на побережье.",
        "en": "Slow mornings, sea air and little towns along the coast."
      }
    },
    {
      "id": "japan",
      "name": {
        "ru": "По следам сакуры",
        "en": "Following the blossoms"
      },
      "country": {
        "ru": "Япония",
        "en": "Japan"
      },
      "start": "2026-04-02",
      "end": "2026-04-12",
      "status": "completed",
      "image": "japan",
      "notes": {
        "ru": "Киото, тихие сады и прогулки без спешки. Поездка, которую хочется повторить.",
        "en": "Kyoto, quiet gardens and unhurried walks. A journey worth repeating."
      }
    }
  ],
  "bookings": [
    {
      "id": "b1",
      "tripId": "altai",
      "type": "flight",
      "title": "Москва — Горно-Алтайск",
      "titleEn": "Moscow — Gorno-Altaysk",
      "date": "2027-06-14",
      "code": "DEMO-AV14",
      "amount": "12400",
      "currency": "RUB"
    },
    {
      "id": "b2",
      "tripId": "altai",
      "type": "stay",
      "title": "Дом у Катуни",
      "titleEn": "A house by the Katun",
      "date": "2027-06-14",
      "code": "DEMO-HT20",
      "amount": "36000",
      "currency": "RUB"
    },
    {
      "id": "b3",
      "tripId": "italy",
      "type": "stay",
      "title": "Casa di Mare · Лигурия",
      "titleEn": "Casa di Mare · Liguria",
      "date": "2027-07-08",
      "code": "DEMO-IT08",
      "amount": "680",
      "currency": "EUR"
    }
  ],
  "places": [
    {
      "id": "p1",
      "city": "Москва",
      "cityEn": "Moscow",
      "country": "RUS",
      "lat": 55.75,
      "lon": 37.62
    },
    {
      "id": "p2",
      "city": "Казань",
      "cityEn": "Kazan",
      "country": "RUS",
      "lat": 55.8,
      "lon": 49.12
    },
    {
      "id": "p3",
      "city": "Рим",
      "cityEn": "Rome",
      "country": "ITA",
      "lat": 41.9,
      "lon": 12.5
    },
    {
      "id": "p4",
      "city": "Киото",
      "cityEn": "Kyoto",
      "country": "JPN",
      "lat": 35.01,
      "lon": 135.77
    },
    {
      "id": "p5",
      "city": "Тбилиси",
      "cityEn": "Tbilisi",
      "country": "GEO",
      "lat": 41.72,
      "lon": 44.79
    },
    {
      "id": "p6",
      "city": "Стамбул",
      "cityEn": "Istanbul",
      "country": "TUR",
      "lat": 41.01,
      "lon": 28.98
    }
  ],
  "profile": "Анна"
};
export const participantRoutes = [
  {
    "id": "skye",
    "name": {
      "ru": "Тропа над облаками",
      "en": "A trail above the clouds"
    },
    "location": {
      "ru": "Остров Скай, Шотландия",
      "en": "Isle of Skye, Scotland"
    },
    "image": "forest",
    "description": {
      "ru": "Зелёные склоны, туман в долине и горизонт, который хочется разглядывать без спешки. Соберите свой маршрут из маленьких открытий.",
      "en": "Green slopes, mist in the valley and a horizon worth slowing down for. Build your own route from little discoveries."
    },
    "points": [
      {
        "lat": 57.6288,
        "lon": -6.2929,
        "name": {
          "ru": "Начало пути",
          "en": "The beginning"
        },
        "notes": {
          "ru": "Проверьте свои планы перед прогулкой и выберите первую остановку.",
          "en": "Check your plans and choose your first stop."
        },
        "icon": "pin"
      },
      {
        "lat": 57.6332,
        "lon": -6.2868,
        "name": {
          "ru": "Зелёная долина",
          "en": "The green valley"
        },
        "notes": {
          "ru": "Пауза, чтобы оглядеться вокруг и сделать пару кадров.",
          "en": "A moment to look around and capture a few memories."
        },
        "icon": "heart"
      },
      {
        "lat": 57.6378,
        "lon": -6.2815,
        "name": {
          "ru": "Выше облаков",
          "en": "Above the clouds"
        },
        "notes": {
          "ru": "Добавьте сюда свои заметки о месте и впечатления от поездки.",
          "en": "Add your own notes and memories from the journey."
        },
        "icon": "map"
      },
      {
        "lat": 57.6337,
        "lon": -6.2721,
        "name": {
          "ru": "Новый горизонт",
          "en": "A new horizon"
        },
        "notes": {
          "ru": "Последняя точка схемы — или начало нового приключения.",
          "en": "The final stop in this diagram, or the beginning of another adventure."
        },
        "icon": "check"
      }
    ]
  },
  {
    "id": "altai",
    "name": {
      "ru": "Там, где дышат горы",
      "en": "Where the mountains breathe"
    },
    "location": {
      "ru": "Алтай, Россия",
      "en": "Altai, Russia"
    },
    "image": "mountains",
    "description": {
      "ru": "Река, лес и горы на горизонте. Сохраните места, к которым хочется вернуться, и соедините их в свою историю.",
      "en": "A river, a forest and mountains on the horizon. Save the places you want to return to and connect them into your own story."
    },
    "points": [
      {
        "lat": 50.091,
        "lon": 86.45,
        "name": {
          "ru": "У реки",
          "en": "By the river"
        },
        "notes": {
          "ru": "Первая точка демонстрационной схемы. Здесь можно начать свой план.",
          "en": "The first point of this sample diagram. Start your own plan here."
        },
        "icon": "pin"
      },
      {
        "lat": 50.078,
        "lon": 86.469,
        "name": {
          "ru": "Лесная остановка",
          "en": "A forest stop"
        },
        "notes": {
          "ru": "Время остановиться и записать маленькие открытия.",
          "en": "Time to pause and write down a little discovery."
        },
        "icon": "heart"
      },
      {
        "lat": 50.061,
        "lon": 86.48,
        "name": {
          "ru": "Горизонт",
          "en": "The horizon"
        },
        "notes": {
          "ru": "Отметьте здесь любимый вид или место будущей прогулки.",
          "en": "Mark a favorite view or the place for a future walk."
        },
        "icon": "map"
      },
      {
        "lat": 50.051,
        "lon": 86.506,
        "name": {
          "ru": "Следующая глава",
          "en": "The next chapter"
        },
        "notes": {
          "ru": "Добавляйте собственные точки прямо на карте.",
          "en": "Add your own stops directly on the map."
        },
        "icon": "check"
      }
    ]
  },
  {
    "id": "coast",
    "name": {
      "ru": "Навстречу морю",
      "en": "Towards the sea"
    },
    "location": {
      "ru": "Лигурия, Италия",
      "en": "Liguria, Italy"
    },
    "image": "italy",
    "description": {
      "ru": "Маленькие города, морской воздух и прогулка без спешки. У каждого поворота — свой повод остановиться.",
      "en": "Little towns, sea air and an unhurried walk. Every bend is another reason to pause."
    },
    "points": [
      {
        "lat": 44.1197,
        "lon": 9.7089,
        "name": {
          "ru": "Утро у моря",
          "en": "Morning by the sea"
        },
        "notes": {
          "ru": "Начните новую историю с любимого места на побережье.",
          "en": "Start a new story at a favorite spot on the coast."
        },
        "icon": "pin"
      },
      {
        "lat": 44.1231,
        "lon": 9.7123,
        "name": {
          "ru": "Тихая улица",
          "en": "A quiet street"
        },
        "notes": {
          "ru": "Сохраните небольшое открытие по пути.",
          "en": "Save a little discovery along the way."
        },
        "icon": "heart"
      },
      {
        "lat": 44.126,
        "lon": 9.7182,
        "name": {
          "ru": "Панорама",
          "en": "The panorama"
        },
        "notes": {
          "ru": "Место для фотографий и заметок о путешествии.",
          "en": "A place for photographs and travel notes."
        },
        "icon": "map"
      },
      {
        "lat": 44.13,
        "lon": 9.722,
        "name": {
          "ru": "Дальше — больше",
          "en": "More to discover"
        },
        "notes": {
          "ru": "Продолжите маршрут своими точками.",
          "en": "Continue the route with your own stops."
        },
        "icon": "check"
      }
    ]
  }
];