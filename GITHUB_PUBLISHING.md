# Установка и обновления через GitHub

В Foundry откройте «Дополнительные модули» → «Установить модуль» и вставьте [постоянный манифест](https://github.com/AcklayVers/sf2e-netrunning/releases/latest/download/module.json) в поле Manifest URL. Последующие версии доступны через проверку обновлений в Foundry.

[Скачать последний ZIP](https://github.com/AcklayVers/sf2e-netrunning/releases/latest/download/sf2e-netrunning.zip) · [Все выпуски](https://github.com/AcklayVers/sf2e-netrunning/releases)

Для выпуска обновления увеличьте версию и проверьте модуль. Проверочный ZIP собирается из файлов, добавленных в Git.

```text
python tools/set-version.py НОВАЯ_ВЕРСИЯ
node --test tests/*.test.mjs
python -m unittest discover -s tools -p test_release.py
python tools/release.py --repository AcklayVers/sf2e-netrunning --output dist
```

После коммита и отправки `main` GitHub Actions повторяет проверки и публикует выпуск с манифестом, ZIP и файлом SHA256SUMS. В манифесте постоянная ссылка используется для обновлений, а ссылка скачивания указывает на ZIP конкретной версии.
