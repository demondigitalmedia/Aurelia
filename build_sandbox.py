# Assemble the Flightline Flight Sandbox into one page: sandbox/sandbox.html with the shared engines inline.
import os
D = os.path.dirname(os.path.abspath(__file__)); ENG = os.path.join(D, 'engines')
page = open(os.path.join(D, 'sandbox', 'sandbox.html')).read()
eng = ''.join(open(os.path.join(ENG, f)).read() + '\n' for f in ['flightline-physics.js', 'ddm-materials.js', 'ddm-contact.js', 'flightline-target.js'])
html = page.replace('<!--ENGINES-->', '<script>\n' + eng + '</script>')
out = os.path.join(D, 'dist', 'flight-sandbox.html')
os.makedirs(os.path.dirname(out), exist_ok=True); open(out, 'w').write(html); print(out, len(html))
