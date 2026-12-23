# playground

Tools to try the geocoders. They're for development only: nothing builds them, and the package doesn't export them.

## Config

Both tools read `config.yaml`, whose schema, in [./config.ts](./config.ts), describes each field, with its default and
limits. To make it, copy the example config, from the package folder, then edit it:

```sh
cp playground/config.example.yaml playground/config.yaml
```

## Comparison tool

A page to compare what the geocoders find, in [./web/](./web/).

### Running

1. Make the [config](#config).

2. Run the tool, from the package folder:

    ```sh
    yarn dev
    ```

3. Open the address it shows.

## Benchmark

A script that measures how often the geocoders find the searched place, in [./scripts/](./scripts/).

### Running

1. Make the [config](#config), with `isBatchable: true` on the geocoders to search with.

2. Make a CSV of [search cases](#search-cases).

3. Run the script, from the package folder:

    ```sh
    yarn benchmark <search-cases.csv>
    ```

    A relative path to the CSV starts from the package folder.

### Options

| Option                    | Default | Meaning                                                                                          |
| ------------------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `--max-distance <meters>` | `100`   | How far a place can be from where the searched place really is, and still be it                  |
| `--top <counts>`          | `1,4`   | Scores the searches whose place is among the first n results, for each n, like `1,4,10`          |
| `--with-language`         | Off     | Searches with the `language` column, to compare with the searches without it                     |
| `--with-focus`            | Off     | Searches with the `focus_lat` and `focus_lng` columns, to compare with the searches without them |

### Results

For each geocoder, the share of search cases with a result within the max distance of the searched place. A place
counts when any of the results it was made of is.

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
