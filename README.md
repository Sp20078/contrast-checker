# Contrast Checker

A small web app that checks if text is easy to read on its background. It shows the WCAG 2.x contrast ratio and pass/fail grades for AA and AAA. It uses only HTML, CSS and JavaScript. It has no build step and no dependencies.

![Screenshot of the Contrast Checker app](docs/screenshot.png)

## Live demo

https://sp20078.github.io/contrast-checker/

## Features

- Pick a text color and a background color
- Type a hex color like `#1a2b3c` or `#abc`
- Preview the two colors together
- See the contrast ratio
- Check AA and AAA grades for normal text and large text
- Swap the text and background colors
- Share the colors with a link. The page reads the colors from the URL, and the URL updates when the colors change
- Copy the current link with the Copy link button

## Share a link

The page keeps the two colors in the URL. Open a link like this to load the colors:

```
https://sp20078.github.io/contrast-checker/?text=%232563eb&bg=%23ffffff
```

`text` is the text color and `bg` is the background color. The `%23` is the `#` sign. The URL changes when you pick or type a new color, so you can copy the address bar to share the current pair. You can also press the Copy link button. It puts the current link on your clipboard and shows the text "Link copied." for a moment. A missing or bad color in the URL falls back to the default colors.

## Run it

The app uses ES modules, so serve the folder with a local server. For example:

```
python3 -m http.server 8000
```

Then open http://localhost:8000 in a web browser.

## Run the tests

The tests use Node's built-in test runner. You need Node.js 18 or newer. Run this command in the project folder:

```
node --test
```

## How the grades work

| Text size | AA | AAA |
| --- | --- | --- |
| Normal text | 4.5:1 or more | 7:1 or more |
| Large text | 3:1 or more | 4.5:1 or more |

The ratio on screen rounds down to 2 decimals. This way a failing ratio never shows as a passing value.

## License

MIT. See [LICENSE](LICENSE).
