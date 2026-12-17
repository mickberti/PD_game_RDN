from pathlib import Path
import math
import base64

root = Path(__file__).resolve().parents[2]
gear = base64.b64encode((root / 'src/assets/game/gear/gear-8-set1.png').read_bytes()).decode()
atlas = base64.b64encode((root / 'src/assets/game/fantasy_bg/gem-set1.png').read_bytes()).decode()
gear_uri = f'data:image/png;base64,{gear}'
atlas_uri = f'data:image/png;base64,{atlas}'
frames = {
    'green': (25, 178, 387, 387),
    'red': (434, 178, 389, 388),
    'gold': (843, 178, 387, 388),
    'blue': (27, 687, 388, 389),
    'cyan': (432, 687, 388, 389),
    'purple': (843, 687, 387, 389),
}
parts = []

def add(s): parts.append(s)

def label(x, y, value, size=18, fill='#f5ecd0', anchor='middle', weight='600'):
    add(f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="Arial,sans-serif" font-size="{size}" font-weight="{weight}" fill="{fill}">{value}</text>')

def gem(x, y, diameter, color, value, opacity=1, outline=False):
    fx, fy, fw, fh = frames[color]
    add(f'<svg x="{x-diameter/2:.1f}" y="{y-diameter/2:.1f}" width="{diameter}" height="{diameter}" viewBox="{fx} {fy} {fw} {fh}" opacity="{opacity}"><use href="#atlas"/></svg>')
    if outline:
        add(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{diameter/2+3:.1f}" fill="none" stroke="#bff9ff" stroke-width="2"/>')
    label(round(x,1), round(y+diameter*.115,1), value, max(12, int(diameter*.35)), '#ffffff')

def panel(i, title, caption, mode):
    left = 25 + i * 490
    cx, cy = left + 240, 320
    add(f'<rect x="{left}" y="32" width="470" height="558" rx="24" fill="#17231f" stroke="#a88b53" stroke-width="2"/>')
    label(cx, 74, title, 23, '#9cf5ff')
    label(cx, 101, caption, 14, '#d7caa8', weight='400')
    add(f'<use href="#gear" x="{cx-204}" y="{cy-207}"/>')
    values = ['+7', '-4', '+3', '-8', '+5', '-2', '+6', '-3']
    colors = ['green','red','gold','purple','blue','cyan','green','red']
    next1 = ['-5','+2','-6','+4','-7','+8','-2','+5']
    next2 = ['+9','-7','+5','-3','+2','-6','+4','-8']
    for j in range(8):
        angle = -math.pi/2 + j * math.pi/4
        ux, uy = math.cos(angle), math.sin(angle)
        tx, ty = -uy, ux
        x, y = cx + 154*ux, cy + 154*uy
        if mode == 'under':
            p1 = (x - 18, y + 34); p2 = (x + 19, y + 37)
        elif mode == 'center':
            game_radius = 55/2.18
            p1 = (x - game_radius*1.25*ux - game_radius*.9*tx, y - game_radius*1.25*uy - game_radius*.9*ty)
            p2 = (x - game_radius*1.85*ux + game_radius*.08*tx, y - game_radius*1.85*uy + game_radius*.08*ty)
        else:
            previous_angle = angle - math.pi/4
            previous_x, previous_y = cx + 154*math.cos(previous_angle), cy + 154*math.sin(previous_angle)
            chord = math.hypot(previous_x-x, previous_y-y)
            p1 = (x + (previous_x-x)/chord*27.5*1.25, y + (previous_y-y)/chord*27.5*1.25)
            p2 = (x + (previous_x-x)/chord*27.5*2.18, y + (previous_y-y)/chord*27.5*2.18)
        gem(*p2, 29 if mode == 'center' else 24, colors[(j+2)%8], next2[j], .68 if mode == 'center' else .86)
        gem(*p1, 35 if mode == 'center' else 30, colors[(j+1)%8], next1[j], .78 if mode == 'center' else .94)
        gem(x, y, 55, colors[j], values[j], outline=j==0)
    label(cx, 560, 'Attiva   ●   1ª successiva   ●   2ª successiva', 14, '#f5ecd0', weight='400')

add('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1500" height="980" viewBox="0 0 1500 980">')
add(f'<defs><image id="atlas" x="0" y="0" width="1254" height="1254" href="{atlas_uri}"/><image id="gear" width="408" height="414" href="{gear_uri}"/></defs>')
add('<rect width="1500" height="980" fill="#0c1514"/>')
panel(0, 'A · SOTTO LA GEMMA', 'Due valori ai lati, stessi assi sullo schermo', 'under')
panel(1, 'B · VERSO IL CENTRO', 'Coda radiale che segue la rotazione', 'center')
panel(2, 'C · DIREZIONE OPPOSTA', 'Tre sfere sovrapposte verso la gemma precedente', 'clockwise')
add('<rect x="333" y="620" width="834" height="325" rx="25" fill="#26352d" stroke="#b99453" stroke-width="3"/>')
label(750, 662, 'POPUP DETTAGLIO · ANTEPRIMA CON ICONE', 20, '#9cf5ff')
gem(460, 745, 82, 'green', '+7', outline=True)
label(530, 733, 'OPERATORE +7', 22, '#9df3a8', 'start')
label(530, 761, 'Dopo l’uso torna in fondo alla coda', 16, '#eadfc1', 'start', '400')
add('<line x1="365" y1="800" x2="1135" y2="800" stroke="#857a5d"/>')
label(440, 832, 'PROSSIMI', 15, '#9cf5ff', 'start')
gem(615, 872, 64, 'red', '-5')
label(670, 879, '1ª', 16, '#e8d9ad', 'start')
gem(865, 872, 56, 'gold', '+9')
label(915, 879, '2ª', 16, '#e8d9ad', 'start')
add('</svg>')
(root / 'docs/mockups/queue-preview.svg').write_text(''.join(parts), encoding='utf-8')
