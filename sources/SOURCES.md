# Sources and test data

## D&D 5e sample

`examples/example-dnd5e-adriel-foundry.json` is a shortened test fixture derived from a public sample actor JSON in:

- Repository: https://github.com/LeandroSatsuki/Roll20_convertor_to_Foundryvtt
- The original sample includes an Adriel actor export. The fixture in this project is shortened for local mapping tests; it is not presented as the full original export.

## DSA5 mapping

The DSA5 mapping in this module is based on the public Foundry DSA5 system model and actor-sheet templates. Exact reference URLs and the mapped field paths are documented in `DSA5-MAPPING.md`.

The separately supplied `.z01` and `.z02` archive parts are not a complete multi-volume archive without the final `.zip` part. They were not unpacked or used as mapping source.

## Synthetic DSA5 fixture

`examples/example-dsa5-character-structure.json` is synthetic test data authored to exercise the supported DSA5 field structure. It is not sourced from a real user's character and does not contain published character content.
