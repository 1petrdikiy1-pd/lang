# Развёртывание «Фокус · сербский язык»

Приложение полностью статическое: база данных и сервер приложений не нужны. Для синтеза сербской речи браузеру требуется установленный системный голос `sr-RS`; без него текст останется доступен, но качество произношения зависит от запасного голоса ОС.

## Локальный запуск

```bash
python3 -m http.server 8000 --directory .
```

Откройте `http://localhost:8000`. Не запускайте страницу через `file://`: некоторые браузеры ограничивают Web Audio и загрузку локальных ресурсов.

## Nginx

Скопируйте `index.html`, `styles.css`, `app.js`, `content.js` в `/var/www/focus` и используйте конфигурацию:

```nginx
server {
    listen 80;
    server_name example.org;
    root /var/www/focus;
    index index.html;

    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy no-referrer always;
    add_header Permissions-Policy "microphone=(), camera=()" always;
    location / { try_files $uri $uri/ /index.html; }
}
```

Для публичного сервиса включите HTTPS. Web Audio запускается только после действия пользователя — это штатная политика браузеров.

## Docker

```bash
docker build -t focus-serbian .
docker run --rm -p 8080:80 focus-serbian
```

После этого откройте `http://localhost:8080`.

## Нативное окно macOS

На компьютере с Xcode Command Line Tools выполните из корня проекта:

```bash
swiftc macos/FocusSerbian.swift -o FocusSerbian -framework Cocoa -framework WebKit
./FocusSerbian
```

Это создаёт отдельное окно приложения. Подробности и ограничения точности описаны в `macos/README.md`.

## Проверка после развёртывания

1. Откройте раздел «Аудиовизуальная сессия» и убедитесь, что предупреждение и согласие видны.
2. Загрузите тестовый TXT с двумя строками вида `здраво = привет`.
3. Проверьте на наушниках левый и правый каналы на минимальной громкости.
4. Запустите сессию, затем остановите кнопкой и клавишей Escape.
5. Проверьте наличие сербского голоса в настройках ОС; браузерный TTS не гарантирует его установку.
6. Откройте карточки, ответьте и перезагрузите страницу: прогресс должен сохраниться локально.

## Обновление архива

```bash
./scripts/build-archive.sh
```

Команда создаёт `dist/focus-serbian.zip` без Git-метаданных.
