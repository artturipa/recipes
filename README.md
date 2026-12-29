# Recipes

Content for [lihaajaperunaa.net](https://www.lihaajaperunaa.net). Every push to `master` rebuilds the site.

## Add a recipe with the form (easiest, works on a phone)

1. Open **Issues → New issue → Uusi resepti**.
2. Fill in the form, add a photo if you have one, and submit.

A GitHub Action creates the recipe folder, commits it and closes the issue with a link to the recipe.
Only the repository owner and collaborators can publish this way.

## Add a recipe by hand

1. Copy `_template` to a new folder. The folder name becomes the address: `my_recipe` → `/blog/my_recipe`.
2. Edit `blog.md`. Set `published: yes` when the recipe is ready.
3. Put a photo in the same folder.

| Field | Meaning |
|---|---|
| `title` | Recipe name |
| `description` | One sentence for the front page card |
| `categories` | One or more, separated by commas |
| `publishDate` | `YYYY-MM-DD` |
| `published` | `no` hides the recipe |
| `coverPic` | Optional, a file name such as `photo.jpg` |

- **Cover image:** without `coverPic` the site uses the image that has `cover` in its name, or any other image in the folder that the text does not show. If there is no image, the site shows an illustration.
- **Images in the text:** use the file name only: `![Filling](filling.jpg)`.
- **Older recipes** keep the same fields in `meta.json`. Both ways work.
- Folders that start with `_` or `.` are ignored.
