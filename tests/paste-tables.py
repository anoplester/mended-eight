# Puts tables printed by measure-ends.mjs into the game: python tests/paste-tables.py <printout> reading|blanks|ends
import re, sys
printed = open(sys.argv[1], encoding='utf-8').read()
name, path = {'blanks': ('BLANKS', 'game/src/rivals/read-the-ice-before-the-end-is-over.js'), 'reading': ('READING', 'game/src/rivals/read-the-ice-before-the-end-is-over.js'),
              'ends': ('ENDS_BY_HAMMER_SCORE', 'game/src/hammer/chance-to-win-from-score-ends-and-hammer.js')}[sys.argv[2]]
shape = re.compile(r'export const ' + name + r' = [\[{].*?[\]}];', re.S)
new = shape.search(printed).group(0)
old = open(path, encoding='utf-8').read()
open(path, 'w', encoding='utf-8', newline='\n').write(shape.sub(lambda _: new, old, count=1))
