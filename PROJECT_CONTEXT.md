# PROJECT_CONTEXT — Протоколи безпеки (Proto)

Актуальное состояние демонстрационного frontend виртуального кампуса на момент завершения этапа локализации и интеграции.

## Продукт

- Рабочее название: **Протоколи безпеки** / Safety Protocols (бренд не финализирован).
- Стек: vanilla HTML/CSS + ES modules, `npm start` → `http://127.0.0.1:8000/`.
- Эталон механики крыла: `reference/Safety_Academy_V3_4.html` (не изменять).
- Backend, авторизация, платежи и реальный учебный контент — вне текущего этапа.

## Сцены и поток

```
index.html (хол)
  → corridor.html (крыло протоколов)
    → аудитория (растр) → демо-панель обучения
```

Доступно крыло `protocols`. Крылья `special` и `other` закрыты интерфейсно (`wingAvailability` + toast «Матеріал готується» / «Content Coming Soon»).

## Общие модули

| Модуль | Путь |
|---|---|
| SiteHeader / SiteFooter | `src/site/` |
| CookieManager | `src/cookies/` |
| i18n UK/EN | `src/i18n/` |
| Локализация холла | `src/scenes/lobby-localization.js` |
| Модалки холла | `src/scenes/lobby-modals.js` |
| Каталог / поиск | `src/scenes/lobby-material-catalog.js` |
| Управление коридором | `src/scenes/corridor-controls.js` |

Язык хранится в `localStorage` (`academy-language`). Согласие cookies — `proto-lobby-consent-v1`.

## Языки

- UI-переключатель: **UK / EN**.
- Внутренние коды: `uk`, `en`.
- Словари: по 140 ключей с проверкой паритета в `npm run check`.
- Допустимые исключения: outline демо-урока в панели обучения (английские заголовки Introduction…), международные обозначения PROTOCOL, имена собственные.

## Документы

- Ограничения: `AGENTS.md`
- Визуал: `DESIGN.md`
- Карта и журнал агентов: `CODE_MAP.md`
- Проверки: `TESTS.md`, `docs/IMPLEMENTATION_REPORT.md`, `docs/qa/*`
