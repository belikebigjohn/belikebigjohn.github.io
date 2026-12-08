// Содержимое сайта. Все пути указаны относительно index.html
window.SITE_CONTENT = {
  // Фото владельца. Используется на главной и /about/
  portrait: "assets/media/avatar.jpg?v=1a5848a1d0b031b3",
  guestbook: {
    snapshot: "assets/guestbook.json",
    discussion: "https://github.com/belikebigjohn/belikebigjohn.github.io/discussions/1"
  },
  // Только файлы, явно выбранные для публичной галереи
  gallery: [
    { id: "photo4", kind: "image", src: "assets/media/photo4.jpg?v=68e4013c5f89e949", caption: "" }
  ],
  // Только фотографии второй перелистывающейся вкладки
  collage: [
    { id: "photo1", kind: "image", src: "assets/media/photo1.jpg?v=cfc991bd1567084b", caption: "Фото 1" },
    { id: "photo2", kind: "image", src: "assets/media/photo2.jpg?v=063b6a5830c09599", caption: "Фото 2" },
    { id: "photo3", kind: "image", src: "assets/media/photo3.jpg?v=4d3f94d398f02af7", caption: "Фото 3" }
  ],
  // Фото соревнований открываются независимо от галереи и коллажа
  events: [
    { id: "kvantoriada", kind: "image", src: "assets/media/kvantoriada.jpg?v=40e506d8f5029766", caption: "Югорская Кванториада, битва роботов" }
  ],
  // Файлы музыки можно положить в assets/audio
  // Пример: { src: "assets/audio/track.mp3", title: "Название", artist: "Исполнитель" }
  tracks: [],
  note: ""
};
