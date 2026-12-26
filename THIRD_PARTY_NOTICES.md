# Сторонние компоненты

Реестр охватывает зависимости веб-приложения и сервера, прямые инструменты разработки и подготовку 3D-моделей. Версии сверены с установленными пакетами. Полное дерево пакетов JavaScript зафиксировано в [pnpm-lock.yaml](pnpm-lock.yaml). Тексты лицензий и уведомления об авторстве собраны в [docs/licenses](docs/licenses/).

## Веб-приложение

| Компонент и источник | Версия | Назначение | Условия |
| --- | --- | --- | --- |
| [React](https://github.com/react/react) | 19.3.1 | Интерфейс | [MIT](docs/licenses/react.txt) |
| [React DOM](https://github.com/react/react/tree/main/packages/react-dom) | 19.3.1 | Отрисовка в браузере | [MIT](docs/licenses/react-dom.txt) |
| [Scheduler](https://github.com/react/react/tree/main/packages/scheduler) | 0.28.0 | Планирование работы React DOM | [MIT](docs/licenses/scheduler.txt) |
| [Three.js](https://github.com/mrdoob/three.js) | 0.188.0 | 3D-сцена, загрузчик GLB и анимация | [MIT](docs/licenses/three.txt) |
| [Lucide React](https://github.com/lucide-icons/lucide) | 1.96.0 | Значки, включая производные [Feather](https://github.com/feathericons/feather) | [ISC и MIT](docs/licenses/lucide-react.txt) |
| [qrcode.react](https://github.com/zpao/qrcode.react) | 4.2.0 | QR-код для настройки второго фактора | [ISC](docs/licenses/qrcode.react.txt) |
| [QR Code generator](https://github.com/nayuki/QR-Code-generator) | Включён в qrcode.react 4.2.0 | Кодирование данных QR-кода | [MIT](docs/licenses/qrcodegen.txt) |
| [Nunito](https://github.com/googlefonts/nunito) в пакете [@fontsource-variable/nunito](https://github.com/fontsource/font-files) | 5.3.1 | Вариативный шрифт | [SIL OFL 1.1](docs/licenses/fontsource-variable-nunito.txt) |

При передаче отдельной сборки сохраните этот реестр и файлы лицензий веб-компонентов вместе со сборкой. Для MIT и ISC сохраняйте уведомления об авторских правах, условия и отказ от гарантий. Для Nunito передавайте текст OFL и уведомление об авторах. Шрифт можно поставлять в составе приложения. Запрещена отдельная продажа самого шрифта. При изменении шрифта проверьте условия о зарезервированных именах и сохраните OFL.

## Сервер и база данных

Приложение обращается к PostgreSQL через pg. Ниже приведены драйвер, его зависимости из установленного дерева, включая опциональный адаптер pg-cloudflare, и типы TypeScript. Сервер на Node.js использует OTPAuth для проверки одноразовых кодов и его зависимость @noble/hashes.

| Компонент и источник | Версия | Условия |
| --- | --- | --- |
| [web-push](https://github.com/web-push-libs/web-push) | 4.0.0 | [MPL-2.0](docs/licenses/web-push.txt) |
| [@types/web-push](https://github.com/DefinitelyTyped/DefinitelyTyped) | 3.6.4 | [MIT](docs/licenses/types-web-push.txt) |
| [@img/colour](https://github.com/lovell/colour) | 1.1.0 | [MIT](docs/licenses/img-colour.txt) |
| [@img/sharp-win32-x64](https://github.com/lovell/sharp) | 0.35.6 | [Apache-2.0 AND LGPL-3.0-or-later](docs/licenses/img-sharp-win32-x64.txt) |
| [detect-libc](https://github.com/lovell/detect-libc) | 2.1.2 | [Apache-2.0](docs/licenses/detect-libc.txt) |
| [semver](https://github.com/npm/node-semver) | 7.8.6 | [ISC](docs/licenses/semver.txt) |
| [sharp](https://github.com/lovell/sharp) | 0.35.6 | [Apache-2.0](docs/licenses/sharp.txt) |
| [OTPAuth](https://github.com/hectorm/otpauth) | 9.6.0 | [MIT](docs/licenses/otpauth.txt) |
| [@noble/hashes](https://github.com/paulmillr/noble-hashes) | 2.4.0 | [MIT](docs/licenses/noble-hashes.txt) |
| [@types/pg](https://github.com/DefinitelyTyped/DefinitelyTyped) | 8.23.1 | [MIT](docs/licenses/types-pg.txt) |
| [pg-cloudflare](https://github.com/brianc/node-postgres) | 1.4.1 | [MIT](docs/licenses/pg-cloudflare.txt) |
| [pg-connection-string](https://github.com/brianc/node-postgres) | 2.14.1 | [MIT](docs/licenses/pg-connection-string.txt) |
| [pg-int8](https://github.com/charmander/pg-int8) | 1.0.1 | [ISC](docs/licenses/pg-int8.txt) |
| [pg-pool](https://github.com/brianc/node-postgres) | 3.14.0 | [MIT](docs/licenses/pg-pool.txt) |
| [pg-protocol](https://github.com/brianc/node-postgres) | 1.16.1 | [MIT](docs/licenses/pg-protocol.txt) |
| [pg-types](https://github.com/brianc/node-pg-types) | 2.2.0 | [MIT](docs/licenses/pg-types.txt) |
| [pg](https://github.com/brianc/node-postgres) | 8.23.1 | [MIT](docs/licenses/pg.txt) |
| [pgpass](https://github.com/hoegaarden/pgpass) | 1.0.5 | [MIT](docs/licenses/pgpass.txt) |
| [postgres-array](https://github.com/bendrucker/postgres-array) | 2.0.0 | [MIT](docs/licenses/postgres-array.txt) |
| [postgres-bytea](https://github.com/bendrucker/postgres-bytea) | 1.0.1 | [MIT](docs/licenses/postgres-bytea.txt) |
| [postgres-date](https://github.com/bendrucker/postgres-date) | 1.0.7 | [MIT](docs/licenses/postgres-date.txt) |
| [postgres-interval](https://github.com/bendrucker/postgres-interval) | 1.2.0 | [MIT](docs/licenses/postgres-interval.txt) |
| [split2](https://github.com/mcollina/split2) | 4.2.0 | [ISC](docs/licenses/split2.txt) |
| [xtend](https://github.com/Raynos/xtend) | 4.0.2 | [MIT](docs/licenses/xtend.txt) |

Сервер проверяет и перекодирует изображения в sharp. Для проверенной сборки Windows x64 сохранён [реестр нативных библиотек поставщика](docs/licenses/sharp-windows-notices.md), включая libvips 8.18.8. В репозиторий входят исходники приложения и манифест зависимостей. Перед передачей готовых бинарных сборок проверьте лицензии для каждой платформы, включая условия [GNU LGPLv3](https://www.gnu.org/licenses/lgpl-3.0.html) о распространении библиотек, доступности соответствующих исходников и возможности замены библиотек. Поставщик публикует [процесс сборки libvips](https://github.com/lovell/sharp-libvips).

При распространении серверных пакетов приложите их тексты лицензий и уведомления об авторских правах. Для pg-types и pgpass тексты лицензий взяты из README соответствующих пакетов.

[PostgreSQL](https://www.postgresql.org/download/windows/) 18.7 и утилиты командной строки установлены отдельно из [сборки EDB 18.7-4 для Windows x64](https://www.enterprisedb.com/download-postgresql-binaries). При распространении PostgreSQL сохраняйте [текст лицензии и уведомления](docs/licenses/postgresql.txt). При передаче самого дистрибутива EDB дополнительно сохраните уведомления о его сторонних компонентах. Бинарные файлы СУБД в репозиторий не включены.

## Разработка и тестирование

| Инструмент | Версия | Условия |
| --- | --- | --- |
| [pnpm](https://github.com/pnpm/pnpm) | 11.25.0 | MIT, внешняя установка |
| [TypeScript](https://github.com/microsoft/TypeScript) | 7.1.2 | [Apache-2.0](docs/licenses/typescript.txt), [NOTICE](docs/licenses/typescript-NOTICE.txt) |
| [Vite](https://github.com/vitejs/vite) | 8.4.6 | [MIT и уведомления зависимостей](docs/licenses/vite.txt) |
| [Vitest](https://github.com/vitest-dev/vitest) | 5.1.2 | [MIT и уведомления зависимостей](docs/licenses/vitest.txt) |
| [@playwright/test](https://github.com/microsoft/playwright) | 1.66.1 | [Apache-2.0](docs/licenses/playwright-test.txt), [NOTICE](docs/licenses/playwright-test-NOTICE.txt) |
| [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped) | [@types/node 26.6.12](docs/licenses/types-node.txt), [@types/react 19.3.4](docs/licenses/types-react.txt), [@types/react-dom 19.3.0](docs/licenses/types-react-dom.txt), [@types/three 0.188.0](docs/licenses/types-three.txt) | MIT |

## Производство графики

- [Blender 5.2.6 LTS](https://github.com/blender/blender) применяется для моделирования, рендера и анимации. См. [уведомление о GNU GPL из дистрибутива](docs/licenses/blender-copyright.txt). Сам редактор в репозиторий не входит.
- [glTF-Blender-IO 5.2.42](https://github.com/KhronosGroup/glTF-Blender-IO) входит в установленный Blender. Экспортёр распространяется по [Apache-2.0](https://github.com/KhronosGroup/glTF-Blender-IO/blob/main/LICENSE.txt).
- [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator) используется локально через пакет gltf-validator 2.0.0-dev.3.10. Сохранены [Apache-2.0](docs/licenses/gltf-validator.txt) и [NOTICES](docs/licenses/gltf-validator-NOTICES.txt).

При распространении самих инструментов Apache-2.0 сохраняйте лицензию и применимые уведомления, отмечайте изменённые файлы. Для распространения Blender отдельно проверьте условия GNU GPL и доступность соответствующих исходников. Обновляйте реестр при изменении состава сборки. Условия перечисленных компонентов относятся к их собственным материалам. Вопрос лицензии кода и персонажей «Моего мира» остаётся за владельцем проекта.

## Инструменты графики 0.14

- [meshoptimizer](https://github.com/zeux/meshoptimizer) 1.1.1 для упаковки и декодер 1.3 из поставки Three.js 0.188.0. [Лицензия MIT](docs/licenses/meshoptimizer.md).
- [Nanolize](https://github.com/NVlabs/nanolize) — изученные ревизии, локальные навыки и условия [описаны отдельно](docs/NANOLIZE_INTEGRATION.md). Код и материалы Rally не распространяются с приложением.
- Python 3.13.17 и встроенный в Blender Python 3.13.13 используются локально. [Условия PSF](https://docs.python.org/3/license.html).
- WebKit 27.2 из Playwright, сборка 2413, использован для проверки сенсорного управления. Части WebKit распространяются по LGPL и BSD. [Лицензии WebKit](https://webkit.org/licensing-webkit/).
- Google Chrome 160.0.8195.44 использован для запуска проверок и захвата экрана. [Условия браузера](https://www.google.com/chrome/terms/). Исполняемые файлы обоих браузеров в проект не включены.
- [FFmpeg](https://ffmpeg.org/legal.html) 9.0.2 essentials с libx264 используется отдельно при сборке ролика. В этой локальной сборке включена GPL версии 3 или новее. Исполняемые файлы инструментов и дистрибутив Chrome 160.0.8195.44 в проект не входят. Playwright 1.66.1 управляет браузером. Данные условий сборки проверяются командами ffmpeg -version и ffmpeg -L.
- WebP, видеозапись интерфейса и иллюстрации подготовлены для «Моего мира». Музыка, звуки Rally, сторонние HDRI и библиотеки защищённых моделей в ролике не используются.

## Встроенная учебная речь

- [Piper](https://github.com/OHF-Voice/piper1-gpl) 1.9.2 используется как отдельный инструмент офлайн-сборки, GPL-3.0-or-later. Движок, веса и конфигурации моделей не входят в поставку приложения. В репозитории опубликованы записи собственных учебных реплик и метки движения губ.
- Для двух русских моделей medium изучены [карточка Дмитрия](https://huggingface.co/rhasspy/piper-voices/blob/main/ru/ru_RU/dmitri/medium/MODEL_CARD) и [карточка Дениса](https://huggingface.co/rhasspy/piper-voices/blob/main/ru/ru_RU/denis/medium/MODEL_CARD). В обеих для исходных голосовых наборов указана CC0. В карточках также раскрыты исходные модели дообучения. Сведения о наборе не распространяют CC0 на программный код, весь каталог голосов или платформу.
- MP3 подготовлены FFmpeg с libmp3lame. Использование движков на устройстве определяется его настройками. Внешний сервис синтеза и имитация голоса публичного лица не применялись.
