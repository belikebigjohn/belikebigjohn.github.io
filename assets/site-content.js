// Содержимое сайта. Все пути указаны относительно index.html
window.SITE_CONTENT = {
  // Замените путь, когда будет готов личный портрет. Используется на главной и /about/
  portrait: "assets/media/github-avatar.jpg",
  guestbook: {
    repo: "belikebigjohn/belikebigjohn.github.io",
    repoId: "R_kgDOWLsAbQ",
    category: "Announcements",
    categoryId: "DIC_kwDOWLsAbc4DM_FU",
    number: 1,
    discussion: "https://github.com/belikebigjohn/belikebigjohn.github.io/discussions/1"
  },
  // Только файлы, явно выбранные для публичной галереи
  gallery: [
    { id: "photo4", kind: "image", src: "assets/media/photo4.jpg", caption: "" }
  ],
  // Только фотографии второй перелистывающейся вкладки
  collage: [
    { id: "photo1", kind: "image", src: "assets/media/photo1.jpg", caption: "Фото 1" },
    { id: "photo2", kind: "image", src: "assets/media/photo2.jpg", caption: "Фото 2" },
    { id: "photo3", kind: "image", src: "assets/media/photo3.jpg", caption: "Фото 3" }
  ],
  // Фото соревнований открываются независимо от галереи и коллажа
  events: [
    { id: "kvantoriada", kind: "image", src: "assets/media/kvantoriada.jpg", caption: "Югорская Кванториада, битва роботов" }
  ],
  // Файлы музыки можно положить в assets/audio
  // Пример: { src: "assets/audio/track.mp3", title: "Название", artist: "Исполнитель" }
  tracks: [],
  note: ""
};
