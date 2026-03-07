# @moontalk/libretranslate

Библиотека для работы с API LibreTranslate в проекте MoonTalk.

## Содержание

- [Обзор](#обзор)
- [Установка](#установка)
- [Быстрый старт](#быстрый-старт)
- [API](#api)
- [Документация](#документация)
- [Требования](#требования)

## Обзор

Библиотека предоставляет функцию `translate` для перевода текста через API LibreTranslate. Поддерживает автоопределение языка, альтернативные переводы, кастомный baseUrl и API-ключ. Использует Zod для валидации ответов и типы из `@moontalk/types`.

## Установка

```bash
pnpm i @moontalk/libretranslate
```

## Быстрый старт

```typescript
import { translate } from "@moontalk/libretranslate"

const result = await translate({
  text: "Hello, world!",
  source: "en",
  target: "ru",
})
console.log(result.translatedText) // "Привет, мир!"
```

С автоопределением языка:

```typescript
const result = await translate({
  text: "Bonjour",
  source: "auto",
  target: "en",
})
console.log(result.translatedText) // "Hello"
console.log(result.detectedLanguage) // { code: "fr", confidence: 0.95 }
```

## API

### Функции

- `translate(options)` — переводит текст через API LibreTranslate; возвращает `Promise<TranslateResponse>`; выбрасывает `Error` при ошибке запроса

### Типы

- `TranslationOptions` — параметры перевода (`text`, `source`, `target`, `format?`, `alternatives?`, `baseUrl?`, `apiKey?`, `fetch?`)
- `TranslationFormat` — `"text"` | `"html"`
- `TranslateResponse` — ответ (`translatedText`, `detectedLanguage?`, `alternatives?`)
- `DetectedLanguage` — информация об определённом языке (`code`, `confidence`)

### Константы

- `defaultBaseUrl` — URL по умолчанию (`https://libretranslate.com`)

## Документация

Подробная документация:

- [Структура проекта](documents/STRUCTURE.md)
- [Скрипты](documents/SCRIPTS.md)
- [Руководство по стилю](documents/STYLE_GUIDE.md) — при использовании в других проектах MoonTalk

Полная документация API доступна в JSDoc-комментариях. Используйте автодополнение IDE для просмотра.

## Требования

- Node.js >= 22.0.0
- pnpm >= 10.17.0
- TypeScript >= 5.9.0
