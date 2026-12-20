# Payal Mohapatra

Open `index.html` directly for the homepage. It shares the theme and navigation with `beyond_academics/index.html` using `assets/css/journal.css` and `assets/js/journal.js`. The remaining legacy pages still use Jekyll.

- Edit the bio, portrait and contact links in the `about` section.
- List each selected paper once in `publications`, newest year first. Give it space-separated `data-topics` for its design goals (`efficiency`, `robustness`, `adaptivity`), modalities and data (`multimodal`, `time-series`, `speech`) and application domains (`health`, `wearables`, `language-models`). Use `adaptivity` when the system changes which inputs or computational resources it uses during inference or training. Readers can select one topic at a time and click it again to show all papers.
- Use a complete original figure in `assets/images/papers/`. Link its `folio-figure` element to the figure in the paper, set `data-figure` to the short paper name, and give the image descriptive alt text. Omit the element for a text-only entry.
- Add dated News entries at the top of the scrolling list. Use `YYYY-MM` for the `datetime` attribute.
- Recognition shows all entries. Inside `resource-links`, add the class `video` for recordings, `materials` for slides or posters, and `press` for media coverage. Other resources use blue.
- The old About and Publications addresses forward to homepage sections. Beyond Academics uses its original URL. The corresponding Markdown sources are retained for reference and excluded from generation.

Run `python3 tests/check_home.py` to check both pages, links and publication filters. Keep personal drafts and backups outside the published files.

## Original template documentation

A Github Pages template for academic websites. This was forked (then detached) by [Stuart Geiger](https://github.com/staeiou) from the [Minimal Mistakes Jekyll Theme](https://mmistakes.github.io/minimal-mistakes/), which is © 2016 Michael Rose and released under the MIT License. See LICENSE.md.

I think I've got things running smoothly and fixed some major bugs, but feel free to file issues or make pull requests if you want to improve the generic template / theme.

### Note: if you are using this repo and now get a notification about a security vulnerability, delete the Gemfile.lock file. 

# Instructions

1. Register a GitHub account if you don't have one and confirm your e-mail (required!)
1. Fork [this repository](https://github.com/academicpages/academicpages.github.io) by clicking the "fork" button in the top right. 
1. Go to the repository's settings (rightmost item in the tabs that start with "Code", should be below "Unwatch"). Rename the repository "[your GitHub username].github.io", which will also be your website's URL.
1. Set site-wide configuration and create content & metadata (see below -- also see [this set of diffs](http://archive.is/3TPas) showing what files were changed to set up [an example site](https://getorg-testacct.github.io) for a user with the username "getorg-testacct")
1. Upload any files (like PDFs, .zip files, etc.) to the files/ directory. They will appear at https://[your GitHub username].github.io/files/example.pdf.  
1. Check status by going to the repository settings, in the "GitHub pages" section
1. (Optional) Use the Jupyter notebooks or python scripts in the `markdown_generator` folder to generate markdown files for publications and talks from a TSV file.

See more info at https://academicpages.github.io/

## To run locally (not on GitHub Pages, to serve on your own computer)

1. Clone the repository and made updates as detailed above
1. Make sure you have ruby-dev, bundler, and nodejs installed: `sudo apt install ruby-dev ruby-bundler nodejs`
1. Run `bundle clean` to clean up the directory (no need to run `--force`)
1. Run `bundle install` to install ruby dependencies. If you get errors, delete Gemfile.lock and try again.
1. Run `bundle exec jekyll liveserve` to generate the HTML and serve it from `localhost:4000` the local server will automatically rebuild and refresh the pages on change.

# Changelog -- bugfixes and enhancements

There is one logistical issue with a ready-to-fork template theme like academic pages that makes it a little tricky to get bug fixes and updates to the core theme. If you fork this repository, customize it, then pull again, you'll probably get merge conflicts. If you want to save your various .yml configuration files and markdown files, you can delete the repository and fork it again. Or you can manually patch. 

To support this, all changes to the underlying code appear as a closed issue with the tag 'code change' -- get the list [here](https://github.com/academicpages/academicpages.github.io/issues?q=is%3Aclosed%20is%3Aissue%20label%3A%22code%20change%22%20). Each issue thread includes a comment linking to the single commit or a diff across multiple commits, so those with forked repositories can easily identify what they need to patch.
