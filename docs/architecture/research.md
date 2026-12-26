# Технический обзор на 26 декабря 2026 года

Снимок публичного GitHub API. Ни один из проектов не помечен архивным. Счётчик включает открытые PR, дата относится к push в репозиторий. Это ориентиры активности, а не подтверждение совместимости или поддержки. Для Prisma учтено перенаправление GitHub.

| Репозиторий | Лицензия API | Последний push | Открыто | Решение |
|---|---|---|---:|---|
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | MIT | 2026-12-24 | 413 | Сцена и GLB. Для WebGL 2 предусмотрен запасной SVG |
| [pmndrs/react-three-fiber](https://github.com/pmndrs/react-three-fiber) | MIT | 2026-12-08 | 29 | Прямое управление Three.js уже работает |
| [pmndrs/drei](https://github.com/pmndrs/drei) | MIT | 2026-12-08 | 88 | Пока нет потребности в адаптерах R3F |
| [pmndrs/react-three-rapier](https://github.com/pmndrs/react-three-rapier) | MIT | 2026-10-12 | 55 | Задания не требуют симуляции столкновений |
| [pixijs/pixijs](https://github.com/pixijs/pixijs) | MIT | 2026-12-23 | 553 | Достаточно SVG для плоских заданий |
| [motiondivision/motion](https://github.com/motiondivision/motion) | MIT | 2026-12-25 | 30 | Клипы хранятся в GLB |
| [statelyai/xstate](https://github.com/statelyai/xstate) | MIT | 2026-12-24 | 112 | Переходы вынесены в чистые функции |
| [goldfire/howler.js](https://github.com/goldfire/howler.js) | MIT | 2025-11-23 | 426 | Пока только локальная речь. Сверить поддержку аудио на мобильных устройствах |
| [blender/blender](https://github.com/blender/blender) | NOASSERTION | 2026-12-25 | 0 | Внешний инструмент, GPL. В приложение не входит |
| [KhronosGroup/glTF-Blender-IO](https://github.com/KhronosGroup/glTF-Blender-IO) | Apache-2.0 | 2026-12-19 | 273 | Экспорт при генерации |
| [KhronosGroup/glTF-Validator](https://github.com/KhronosGroup/glTF-Validator) | Apache-2.0 | 2026-11-24 | 59 | Проверка GLB |
| [donmccurdy/glTF-Transform](https://github.com/donmccurdy/glTF-Transform) | MIT | 2026-12-18 | 84 | Профилировать до сжатия |
| [zeux/meshoptimizer](https://github.com/zeux/meshoptimizer) | MIT | 2026-12-23 | 8 | Проверить выгоду декодирования на слабом оборудовании |
| [rive-app/rive-wasm](https://github.com/rive-app/rive-wasm) | MIT | 2026-12-26 | 67 | Отдельный формат не используется |
| [airbnb/lottie-web](https://github.com/airbnb/lottie-web) | MIT | 2025-09-01 | 866 | Отдельный формат не используется |
| [nestjs/nest](https://github.com/nestjs/nest) | MIT | 2026-12-25 | 83 | Кандидат для постоянного API |
| [prisma/orm](https://github.com/prisma/orm) | Apache-2.0 | 2026-12-26 | 2045 | Кандидат для PostgreSQL. Проверить контекст RLS при работе через пул |
| [radix-ui/primitives](https://github.com/radix-ui/primitives) | MIT | 2026-12-26 | 103 | Пока достаточно HTML dialog |
| [ionic-team/capacitor](https://github.com/ionic-team/capacitor) | MIT | 2026-12-23 | 150 | После проверки PWA и нативных разрешений |
| [microsoft/playwright](https://github.com/microsoft/playwright) | Apache-2.0 | 2026-12-26 | 36 | Проверки в Chrome |

Для действующих компонентов см. [лицензии](../../THIRD_PARTY_NOTICES.md) и [результаты сборки](../../TEST_REPORT.md). Перед подключением остальных проверить их конкретные версии, peerDependencies, нерешённые проблемы и условия распространения. Коммерческая поставка всего комплекта не согласована.

Ориентиры для изучения — [смешивание анимаций Three.js](https://threejs.org/examples/#webgl_animation_skinning_blending) и [PhET Number Play](https://github.com/phetsims/number-play). В уроке ребёнок может выбрать предмет одним нажатием и увидеть накопленный счёт. Сторонние сцены, исходники упражнений и изображения не переносились.
