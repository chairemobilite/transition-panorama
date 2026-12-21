# geocoder

Finds places through geocoding services.

## Commands

Run from this folder, with `yarn <command>`.

| Command                   | What it does                                                          |
| ------------------------- | --------------------------------------------------------------------- |
| `benchmark`               | Measures how often the geocoders find the searched places.            |
| `check`                   | Runs every check and the tests, then type-checks.                     |
| `check:format`            | Checks the formatting.                                                |
| `check:lint`              | Checks the linting.                                                   |
| `dev`                     | Runs the comparison tool.                                             |
| `fix`                     | Fixes what can be fixed automatically.                                |
| `fix:format`              | Fixes the formatting.                                                 |
| `fix:lint`                | Fixes the linting.                                                    |
| `test`                    | Runs the tests.                                                       |
| `test:coverage`           | Runs the tests and reports the library code they cover.               |
| `test:coverage:benchmark` | Runs the benchmark's tests and reports the benchmark code they cover. |

## Comparison tool

A page to compare what the geocoders find, in [./playground/](./playground/). It's for development only:
nothing builds it, and the package doesn't export it.

To run it:

1. Copy the example config:

    ```sh
    cp playground/config.example.yaml playground/config.yaml
    ```

2. List the geocoders to compare in `playground/config.yaml`.

3. Run the tool and open the address it shows:

    ```sh
    yarn dev
    ```

## Benchmark

A script that measures how often the geocoders find the searched place, in [./playground/scripts/](./playground/scripts/).
It sends many requests, so only to the geocoders with `isBenchmarked: true` in `playground/config.yaml`: never public
instances.

```sh
yarn benchmark <search-cases.csv>
```

A relative path to the CSV starts from this folder.

| Option                    | Default | Meaning                                                                                          |
| ------------------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `--max-distance <meters>` | `100`   | How far a place can be from where the searched place really is, and still be it                  |
| `--top <counts>`          | `1,4`   | Scores the searches whose place is among the first n results, for each n, like `1,4,10`          |
| `--with-language`         | Off     | Searches with the `language` column, to compare with the searches without it                     |
| `--with-focus`            | Off     | Searches with the `focus_lat` and `focus_lng` columns, to compare with the searches without them |

### Results

For each geocoder, the share of search cases with a result within the max distance of the searched place:

| Column        | Where the searched place is                                         |
| ------------- | ------------------------------------------------------------------- |
| `top <n>`     | Among the first n places, for each count of `--top`                 |
| `found`       | Among all the places                                                |
| `raw top <n>` | Among the first n results as the service gave them, before grouping |
| `raw found`   | Among all the results as the service gave them, before grouping     |

### Search cases

The CSV has a header, and a row per search case:

| Column      | Required             | Meaning                                             | Example               |
| ----------- | -------------------- | --------------------------------------------------- | --------------------- |
| `query`     | Yes                  | What was searched                                   | `Main Street Library` |
| `lat`       | Yes                  | The latitude of the searched place                  | `45.5`                |
| `lng`       | Yes                  | The longitude of the searched place                 | `-73.6`               |
| `language`  | No                   | The language the search was made in, as a tag       | `fr-CA`               |
| `focus_lat` | No, with `focus_lng` | The latitude of where the places closer come first  | `45.5`                |
| `focus_lng` | No, with `focus_lat` | The longitude of where the places closer come first | `-73.6`               |

A file with an invalid row is refused, before any search.
