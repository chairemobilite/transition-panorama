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

It reads the queries from a CSV with a header and the columns `query`, `lat` and `lng`: what was searched, and where the
searched place really is. An optional `language` column gives the language of each search, like `fr-CA`.

```sh
yarn benchmark <queries.csv> --max-distance <meters>
```

A relative path to the CSV starts from this folder.

For each geocoder, it prints the share of queries whose first place is within that distance of the searched place, and
the share where any place is.
