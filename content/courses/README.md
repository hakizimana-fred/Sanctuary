# Bundled course sources

Authoring format for the Theology Academy. `python3 scripts/build-courses.py` compiles `*.txt` here into `resources/courses/*.json`,
which the app seeds into its local database on first launch (and whenever a course's content hash changes).

Every course needs `source:` and `license:`. Per lesson, `@sources` must separate three kinds of material:
primary texts (public domain, with where to read them), scholarly works consulted (paraphrased, never quoted),
and the lesson text itself (original synthesis written for this app, AI-assisted). Do not add a URL, author, edition or
page number you have not verified.
