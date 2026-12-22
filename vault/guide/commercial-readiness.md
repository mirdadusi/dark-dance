---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Commercial release and name review · 0.30.0

This review covers **Dark Dance**, the title used for 0.30.0. The project has since adopted **Velthrain**. See the [title decision and remaining checks](../evidence/names.md) and [asset inventory](../../tools/asset-rights.json).

22 December 2026 · Reviewed `18e035e` and the local [0.30.0 release](https://github.com/mirdadusi/velthrain/releases/tag/v0.30.0) package. This is a preliminary risk assessment for a Czech developer considering EU and US distribution. It grants no rights, changes no license and cannot establish trademark priority.

**Yes, we can keep the software open source and charge for it.** The most urgent decision concerns the product name. Another fantasy video game already uses the identical title. Get clearance for the current public use now and hold new store submissions, ad spend and merchandise under this name while evaluating a more distinctive replacement.

## What customers, operators and forks can do

| Plan | Practical effect |
| --- | --- |
| Keep the code public and sell access to the official realm | Compatible with [MIT](../../LICENSE). A managed world, moderation, backups and support can be paid services. Others can host competing servers using the same licensed code. |
| Sell downloads, add-ons or a private edition | MIT permits commercial distribution, modification and sublicensing. Preserve the copyright and permission notice in copies and substantial portions. Ship the complete license, including its disclaimer, plus all applicable component notices. MIT alone imposes no obligation to publish later additions. |
| Keep future original expansions private | Decide before publication and separate files, build inputs and distribution terms. Verify the rights to each contribution. A later license change does not take back permissions already granted for distributed MIT copies. Others may maintain or sell those versions. |
| Make a single exclusive commercial product by adding a no-resale term to MIT | Such a restriction would conflict with open source redistribution. Compete on service and distinct, cleared branding. Avoid promising exclusivity over the existing public software. |

The [project philosophy](../../PHILOSOPHY.md) explicitly adds no license conditions. M.I.R.D.A. is a set of values. The [MIT text](https://opensource.org/license/mit), [OSI commercial FAQ](https://opensource.org/faq) and [Open Source Definition](https://opensource.org/osd) explain why charging and open source are compatible. MIT contains no express trademark grant. Copyright permission for a codebase cannot settle who can market a game under a particular name.

## The name already collides in the market

[Steam app 3329140](https://store.steampowered.com/app/3329140/DARK_DANCE/) lists **DARK DANCE**, developed and published by NNIX Inc., released in July 2026. A player looking for our fantasy RPG could reasonably land on their fantasy action game. Different mechanics offer limited protection against confusion in store search, recommendations and support. This is substantial commercial risk even for a free game. The listing alone establishes neither registration, geographic priority nor infringement.

| Search performed on 22 December | Observed result |
| --- | --- |
| [Czech ÚPV](https://isdv.upv.gov.cz/webapp/!resdb.oza.frm), mark wording, all classes and statuses, ignoring diacritics | `DARK DANCE` and `DARKDANCE` each returned zero. The [database scope](https://upv.gov.cz/en/information-sources/national-databases/trademark-databases) includes Czech national, EUIPO and WIPO designations for CZ and EU. Displayed updates were 21, 17 and 18 December respectively. |
| Same form, `(dark% and danc%) or darkdanc%` | One result, EUIPO 17833708, a registered figurative Tango mark in 35 and 41 with the words separated in a longer title. |
| [USPTO](https://tmsearch.uspto.gov/), field tag search, no class filter, `CM:"dark dance" OR CM:darkdance` | No results. Use the field tag search to reproduce this. The default word search also returns unrelated partial matches. |
| Same search, `(CM:dark AND CM:danc*) OR CM:darkdanc*` | Eight results. [US serial 99221761](https://tsdr.uspto.gov/#caseNumber=99221761&caseSearchType=US_APPLICATION&caseType=DEFAULT&searchType=statusSearch), DANCE IN THE DARK, showed live and registered for class 41 dance education and events. Its stated services differ from our game. |

These are snapshots of two search systems. They leave out other national registers, state rights, much unregistered use, and comprehensive visual, phonetic and translation searches. EU law considers similarity of signs and related goods or services. Earlier US commercial use can matter even without a federal registration. See [EU Regulation 2017/1001, articles 8 and 9](https://eur-lex.europa.eu/legal-content/en/ALL/?uri=CELEX%3A32017R1001), [USPTO clearance guidance](https://www.uspto.gov/trademarks/search/comprehensive-clearance-search-similar-trademarks) and [likelihood of confusion](https://www.uspto.gov/trademarks/search/likelihood-confusion).

**The Ashen Vale** also needs a separate check before using it as a new primary title. [A tabletop RPG setting](https://mythinspire.itch.io/ashenvale) uses those words, [Ashen Vale — Idle Chronicles](https://ashen-vale.itch.io/ashen-vale-idle-chronicles) is a browser RPG and [Ashenvale](https://worldofwarcraft.blizzard.com/en-gb/news/9999936) is a World of Warcraft location. This was a marketplace search only. Using a place name inside the story and advertising it as a product brand raise different questions.

**Fantasy design.** A mage, a dark elf, a dwarf, loot rarity and cooperative encounters are broad concepts. Use original silhouettes, symbols, cultures, dialogue, maps and animation. Keep sketches and working files. [Czech Copyright Act § 2](https://www.zakonyprolidi.cz/cs/2000-121) distinguishes ideas and methods from protected expression and can protect qualifying titles and character names. This review did not compare every asset or name against other games.

**Decision path for the owner**

1. Preserve dated release pages, first public builds, store listings and evidence of where each name was used. Keep customer details private. Ask a trademark professional to compare these with NNIX's use, including the current website and public repository.
2. Screen several distinctive names and logos. Search spacing, spelling, sound, translations and dominant elements in [TMview](https://www.tmdn.org/tmview/), [WIPO](https://www.wipo.int/en/web/global-brand-database/index), target national registers, business names, domains, mobile stores, Steam and the web. Screen the realm name and any publisher mark separately. A subtitle is no guarantee.
3. Start with Nice [9, downloadable game software, 090829](https://nclpub.wipo.int/enfr/pdf-download.pdf?classNumber=9&dateInForce=20260101&lang=en&viewMode=flat#page=7) and [41, online game services, 410094](https://nclpub.wipo.int/esen/pdf-download.pdf?classNumber=41&dateInForce=20260101&lang=en&tab=&viewMode=flat#page=3). Check related goods and actual planned services across classes. Record territory, owner, dates, status and goods for each relevant result.
4. Decide whether to retain, negotiate or change the title before filing. If changing it, inventory store metadata, logos, credits, manifests, repository, domains, links and both native allowlists. Preserve account IDs, save migrations, app upgrade identity and solo browser storage. Test old links and existing installs before retiring any endpoint.

## What was actually in the package

The root license, philosophy, [third-party notices](../../THIRD_PARTY_NOTICES.md) and [artwork record](../../ARTWORK.md) matched the checkout. All 50 lockfile packages appear in the notices. Seven ship in the runtime or web output and 43 are listed as development or platform dependencies. The archive bundles `ws` under `node_modules`. The two native test packages retain their own build notices. The downloaded client has the current credits. See [versioning and architecture](review-030.md).

| Material | Evidence and release action |
| --- | --- |
| Three.js, Vite helpers, ws | MIT. Keep the upstream license texts, including [additional Three.js notices](../../tools/three-credits.md). The transmission and dithering shaders cite outside examples. Trace their actual source and terms if a distributor needs a full rights chain. A citation alone establishes neither copying nor a breach. |
| Lucide and Feather icons | Preserve both ISC and MIT notices. [Lucide licensing](https://lucide.dev/license) permits paid distribution under these conditions. |
| Cinzel, Alegreya Sans and Cormorant Garamond | All 18 shipped font files matched the installed originals. Bundle their copyright and [OFL 1.1 terms](https://openfontlicense.org/open-font-license-official-text/), retain OFL on the fonts, avoid selling them alone and respect reserved names if modifying. |
| 15 texture maps, eight Poly Haven sets | [CC0 assets](https://polyhaven.com/license) allow commercial use. Keep the source URLs for provenance. Website content and API access have separate considerations. |
| Other art, narrative and media | All 45 game images matched local inputs. These include the maps, 17 declared generated WebP illustrations, three captures, six rendered portraits and four crest files. The archive also has 116 preview JPEGs and nine videos. Some are documented in groups. No externally supplied rig, animation pack or recorded soundtrack was identified. The game synthesizes audio. |

**Open issue.** The [README](../../README.md#licenses-and-credits) describes MIT for original software. Associated documentation is included in the MIT text. The existing descriptions leave uncertainty about redistribution of standalone illustrations, narrative, logos and preview media. A public file by itself is insufficient evidence of the rights needed to license it. Avoid promises that all assets are exclusive or freely reusable. Review existing grants before clarifying them.

## Before accepting money or new assets

- **Authority to license.** Establish who can exercise rights to code, designs, translations, captures and sound. One Git author identity does not establish this. Check employer, subcontractor and commission agreements, especially [Czech Copyright Act §§ 5, 58 and 61](https://www.zakonyprolidi.cz/cs/2000-121). Agree inbound terms for code and art separately. Preserve attribution and determine whether any future alternative licensing needs additional consent.
- **Generated art.** Retain prompts, reference permissions, actual account and terms at creation, dates and human editing history privately. [OpenAI's European terms](https://openai.com/policies/eu-terms-of-use/) and [business agreement](https://openai.com/policies/services-agreement/) allocate output rights between the parties subject to law. They do not guarantee uniqueness, copyright protection or clearance of third-party material. The [US Copyright Office](https://www.copyright.gov/newsnet/2025/1060.html) addresses sufficient human authorship in the US. Prioritize a human-designed, cleared logo and key art.
- **Asset policy.** Keep MIT for the code. For each art or story collection choose explicit open terms or separate distribution terms after confirming rights. Maintain a redistributable fallback for a complete open build. Write a separate brand-use policy so forks can preserve credits without suggesting endorsement. This is a proposal for the owner.
- **Evidence in the build.** [The notices generator](../../tools/notices.mjs) assumes unlisted packages are tools and top-level WebP files are generated. A new model, nested texture or purchased motion clip can escape classification. Start with the [import checklist](art-workshop.md). Compare a reviewed file manifest and SHA-256 digests with Git, web output, source archive, native packages and marketing media. Fail on omissions, changed files and missing grants. Test with an unlisted GLB. Keep receipts and contracts outside the public tree.
- **Distribution.** Run `npm run notices:check` and open Credits in the actual artifact. Review [Google Play intellectual property](https://support.google.com/googleplay/android-developer/answer/9888072), [Apple sections 4.2, 4.7 and 5.2](https://developer.apple.com/app-store/review/guidelines/) and the [Steam content survey](https://partner.steamgames.com/doc/gettingstarted/contentsurvey) for pre-generated AI if submitting there. Check privacy, account deletion and recovery, online moderation, consumer and store payment rules separately before selling. This review does not certify store eligibility.
