# Product design review

Reviewed: every screen and game at phone (Pixel 7) and tablet (1024×768) size,
plus the speech code. Judged from screenshots and code, not from watching
children play.

## Why Luna sounded robotic

| Finding | Status |
| --- | --- |
| No Hebrew line had a recording, so the phone's built-in voice read all of them, alternating with the natural English voice. **This was the biggest cause.** | Fixed: every Hebrew line is recorded, in Luna's own English voice |
| Each game's introduction was cut off after a moment by the first word. | Fixed: the first prompt waits for the introduction |
| An interrupted line came back: its English half played over the next line, and the phone's Hebrew voice could overlap a recording. | Fixed: one utterance at a time |
| The soft "h" was trimmed off, so "hat" sounded like "cat". | Fixed, found by transcribing every English word back |
| Some Hebrew lines had grammar slips ("להמגדלור"). | Corrected |
| Single words were stretched to 82% speed, which flattens their melody. | Fixed: words 86%, sentences 100%, re-recorded |
| Volume jumped between clips. | Fixed: clips are levelled to the same loudness |
| The same few praise clips repeated, sometimes back to back. | Fixed: six, never the same twice in a row |
| Luna's mouth never moved. | Fixed: it moves while anyone speaks |

## Learning

| Finding | Change |
| --- | --- |
| Captions printed the answer to listening questions ("How many fish? *four*"). | Hidden for counting and spelling questions |
| b/d Detective could be solved by matching identical shapes. | Hear a word, then choose b or d |
| The pictures for yes, no and thank you were ambiguous hands and flowers. | ✅ ❌ 🙏 |
| "Jam" was drawn as a strawberry. | Replaced by "milk" |
| Memory used 8 cards and was mostly luck; it also said a word twice. | 6 cards, the word is said once; removed from the first stage |
| A warm-up looked like the same old words coming back. | Luna says it is a warm-up |

## Clarity

| Finding | Change |
| --- | --- |
| Instructions appeared in two or three places at once. | One place: Luna's caption, which rests on the task |
| On the map, Luna's bubble covered the stop to tap. The next stop was grey, like the locked ones. | Luna moved below the map; the next stop is gold; one big button starts it |
| Painting could freeze the whole page for minutes (a dashed outline shrinking to nothing). | Fixed: 40 of 40 runs finish; before, 5 of 24 froze |
| A tap as the screen changed could press the next button or pot. | New choices ignore taps for a moment |
| The map slid into place on load, so early taps missed. | Opens in place |
| Luna covered shop buttons and the first island. | She sits inside the camp scene, and beside the sea chart |
| A new journal was a wall of question marks. | Words met, a count, and "N more" |
| The camp was an empty box. | A night scene with a prompt to build |

## Not done

- The game teaches single words only. Short phrases ("two blue kites") would
  teach English word order, which is the reverse of Hebrew for colours.
- Islands 2–6 have no content.
- Nothing here has been tested with children.
