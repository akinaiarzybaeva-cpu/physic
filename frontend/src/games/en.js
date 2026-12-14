/* Game content (English). Same shape as ky.js: ['question', 'CORRECT answer', 'wrong', 'wrong', 'explanation']. */
import { B, G, R, Y, arrow, ball, box, circ, line, path, svg } from '../lessons/art.js';

export const formula = [
  ['How do we find speed?', 'v = s / t', 'v = s · t', 'v = t / s', 'Speed is the distance covered in one second.'],
  ['How do we find density?', 'ρ = m / V', 'ρ = m · V', 'ρ = V / m', 'Density is the mass of a unit volume.'],
  ['How do we find the force of gravity?', 'F = m · g', 'F = m / g', 'F = g / m', 'g ≈ 9.8 N/kg.'],
  ['Newton’s second law?', 'F = m · a', 'F = m / a', 'F = v · t', 'Force is proportional to mass and acceleration.'],
  ['Hooke’s law?', 'F = k · x', 'F = k / x', 'F = x / k', 'The elastic force is proportional to the extension.'],
  ['Mechanical work?', 'A = F · s', 'A = F / s', 'A = F · t', 'Work is force multiplied by distance.'],
  ['Power?', 'N = A / t', 'N = A · t', 'N = t / A', 'Power is the work done in one second.'],
  ['Potential energy of a body lifted to a height?', 'E = m · g · h', 'E = m · v', 'E = m · g / h', 'The higher it is, the more energy it has.'],
  ['Kinetic energy?', 'E = m · v² / 2', 'E = m · v / 2', 'E = m · g · h', 'The speed is squared.'],
  ['Electric current?', 'I = q / t', 'I = q · t', 'I = t / q', 'The charge that passes in one second.'],
  ['Area of a rectangle?', 'S = a · b', 'S = a + b', 'S = a / b', 'Multiply the length by the width.'],
  ['Volume of a rectangular box?', 'V = a · b · c', 'V = a + b + c', 'V = a · b', 'Multiply all three dimensions.'],
  ['How do we find distance?', 's = v · t', 's = v / t', 's = t / v', 'It follows from v = s / t.'],
  ['How do we find mass from density?', 'm = ρ · V', 'm = ρ / V', 'm = V / ρ', 'It follows from ρ = m / V.'],
  ['Efficiency?', 'η = A<sub>u</sub> / A<sub>t</sub> · 100%', 'η = A<sub>t</sub> / A<sub>u</sub> · 100%', 'η = A<sub>u</sub> · A<sub>t</sub>', 'Divide the useful work by the total work.'],
];

export const riddle = [
  ['I always pull you towards the ground, but you can’t see me. Who am I?', 'Gravity', 'Inertia', 'Light', 'The Earth pulls all bodies towards itself.'],
  ['When a bus brakes, people say I push you forward. Actually I am not a force. What am I?', 'Inertia', 'Friction', 'A magnet', 'A body keeps its previous speed.'],
  ['Without me you can neither walk nor stop, but I wear machine parts down.', 'Friction', 'Gravity', 'Electric current', 'Friction can be both useful and harmful.'],
  ['I am at the centre of the atom: small but heavy.', 'The nucleus', 'An electron', 'A molecule', 'Almost all the mass of an atom is in its nucleus.'],
  ['My charge is negative and I move outside the nucleus.', 'An electron', 'A proton', 'A neutron', 'A proton is positive, a neutron has no charge.'],
  ['I never disappear and never appear from nothing; I only change my form.', 'Energy', 'Mass', 'Time', 'This is the law of conservation of energy.'],
  ['Pull me and I get longer. Let go and I shrink back.', 'A spring', 'A thread', 'Plasticine', 'An elastic force appears in a spring.'],
  ['I have a scale starting from zero and a spring; I measure force.', 'A dynamometer', 'A thermometer', 'An ammeter', 'Force is measured in newtons.'],
  ['I am a pointer in the sky: find me and you will find north.', 'The North Star', 'Venus', 'Mars', 'The North Star is close to the north celestial pole.'],
  ['I am the Earth’s satellite. My light is not my own.', 'The Moon', 'The Sun', 'Mars', 'The Moon reflects the light of the Sun.'],
  ['Current does not pass through me, so wires are covered with me.', 'An insulator', 'A conductor', 'A battery', 'For example, plastic and rubber.'],
  ['I am a stone high up. I don’t move, but I have energy. Which kind?', 'Potential', 'Kinetic', 'Electrical', 'Energy that depends on height.'],
];

/* Which step has the mistake? */
export const mistake = [
  ['Distance 100 m, time 20 s. Find the speed.', '3) v = 100 · 20 = 2000 m/s', '1) Given: s = 100 m, t = 20 s', '2) Formula: v = s / t', 'You should divide: 100 : 20 = 5 m/s.'],
  ['Mass 500 g. Find the force of gravity (g = 10 N/kg).', '1) m = 500 kg', '2) F = m · g', '3) g = 10 N/kg', '500 g = 0.5 kg, F = 0.5 · 10 = 5 N.'],
  ['m = 2 kg, v = 3 m/s. Find the kinetic energy.', '2) E = 2 · 3 / 2 = 3 J', '1) E = m · v² / 2', '3) The unit is the joule', 'The speed must be squared: 2 · 9 : 2 = 9 J.'],
  ['A stone raised the water from 50 ml to 80 ml. Find its volume.', '2) V = 80 + 50 = 130 ml', '1) V₁ = 50 ml, V₂ = 80 ml', '3) 1 ml = 1 cm³', 'You should subtract: 80 − 50 = 30 ml.'],
  ['Convert 72 km/h to m/s.', '2) 72 · 3.6 = 259.2 m/s', '1) 1 m/s = 3.6 km/h', '3) The answer is written in m/s', 'You should divide: 72 : 3.6 = 20 m/s.'],
  ['A man held a barbell still for 10 s. Find the work done.', '3) The work is large because he got tired', '1) A = F · s', '2) The barbell did not move: s = 0', 'The mechanical work is zero: there is no displacement.'],
  ['A = 600 J, t = 1 min. Find the power.', '2) N = 600 : 1 = 600 W', '1) N = A / t', '3) The unit is the watt', '1 min = 60 s, N = 600 : 60 = 10 W.'],
  ['m = 10 g, V = 5 cm³. Find the density.', '2) ρ = 5 : 10 = 0.5 g/cm³', '1) ρ = m / V', '3) The unit is g/cm³', 'Divide the mass by the volume: 10 : 5 = 2 g/cm³.'],
  ['30 N to the right, 20 N to the left. Find the resultant force.', '2) F = 30 + 20 = 50 N', '1) The forces are opposite', '3) The bigger force points right', 'Opposite forces are subtracted: 30 − 20 = 10 N to the right.'],
  ['Find an astronaut’s mass on the Moon. On Earth it is 60 kg.', '3) m = 60 : 6 = 10 kg', '1) On the Moon g is 6 times smaller', '2) The weight becomes 6 times smaller', 'Only the weight decreases. The mass stays 60 kg.'],
];

export const logic = [
  ['Iron is denser than water. Ice is less dense than water. Which is true?', 'Iron is denser than ice', 'Ice is denser than iron', 'We can’t tell', 'Iron > water > ice.'],
  ['Body A is faster than B, and B is faster than C. Who covers the same distance last?', 'C', 'A', 'B', 'C is the slowest, so it needs the most time.'],
  ['Two identical balls are at heights of 2 m and 8 m. The potential energy of the second one is…', '4 times greater', '6 times greater', 'the same', 'It is directly proportional to height: 8 : 2 = 4.'],
  ['Continue the pattern: 1 s — 5 m, 2 s — 10 m, 3 s — 15 m, 4 s — ?', '20 m', '25 m', '16 m', 'The motion is uniform: 5 m every second.'],
  ['Continue the pattern (speed in free fall): 10, 20, 30, …', '40 m/s', '45 m/s', '60 m/s', 'g = 10 m/s²: the speed grows by 10 m/s every second.'],
  ['The lamp does not light. The battery is new, the lamp is intact. What do you check?', 'Whether the circuit is broken', 'The colour of the lamp', 'The weight of the battery', 'Current flows only in a closed circuit.'],
  ['Three stones were put in water. The level rose by 10, 25 and 15 ml. Which stone is the biggest?', 'The second', 'The first', 'The third', 'The more water it pushes out, the bigger its volume.'],
  ['Glass is not a conductor. Copper is a conductor. A copper wire lies inside a glass tube. Does current flow through the wire?', 'Yes', 'No', 'Only at night', 'The glass surrounds the wire, but the wire itself is not broken.'],
  ['Today is a full moon. Which phase will it be in about two weeks?', 'New moon', 'Full moon', 'First quarter', 'The lunar cycle is 29.5 days; half of it is about two weeks.'],
  ['All planets go around the Sun. The Earth is a planet. So…', 'The Earth goes around the Sun', 'The Sun goes around the Earth', 'The Earth is a star', 'This is a conclusion from the general to the particular.'],
];

/* Picture → concept */
const pic = (body, name) => svg(name, body);
export const picture = [
  [pic(line(60, 160, 420, 160) + box(90, 100, 90, 58, Y) + arrow(180, 130, 340, 130, R), 'A box with an arrow to the right'), 'Pulling force'],
  [pic(ball(240, 50, 24) + arrow(240, 84, 240, 160, R) + line(120, 180, 360, 180), 'An arrow pointing down from a ball'), 'Gravity'],
  [pic(line(160, 14, 320, 14) + path('M240 14 V30 L262 40 L218 56 L262 72 L218 88 L262 104 L240 114 V126') + box(205, 126, 70, 46, R), 'A weight hanging on a spring'), 'Elastic force'],
  [pic(circ(240, 100, 18, R) + circ(240, 100, 80, 'none') + circ(320, 100, 9, B) + circ(160, 100, 9, B), 'A circle with a centre and two small balls on it'), 'Structure of the atom'],
  [pic(`<rect x="90" y="40" width="300" height="120" fill="none" stroke="currentColor" stroke-width="4"/>${circ(240, 40, 22, Y)}${line(225, 25, 255, 55)}${line(255, 25, 225, 55)}`, 'A closed frame with a lamp'), 'Electric circuit'],
  [pic(circ(70, 100, 46, Y) + circ(240, 100, 16, G) + circ(400, 100, 30, B) + line(116, 100, 224, 100), 'Three bodies on one line'), 'Eclipse'],
  [pic(path('M40 170 L240 110 L440 50') + path('M240 112 L210 180 H270 Z') + box(60, 110, 50, 44, Y) + box(380, 26, 34, 32, R), 'A board on a support with two weights'), 'Lever'],
  [pic(path('M60 170 V70 H200 V170 Z') + path('M60 110 H200') + box(290, 120, 50, 50, Y) + arrow(280, 90, 210, 90, R), 'A vessel with water and a cube next to it'), 'Measuring volume'],
];

/* Quest: one problem in each room. */
export const quest = {
  intro: 'The lab door has slammed shut! To get out you must open five locks. The code of each lock is the answer to a problem. You have three tries.',
  rooms: [
    { title: 'Measuring room', q: 'The door says: “The measuring cylinder had 60 ml of water; with the key inside it shows 72 ml. The code is the volume of the key (cm³).”', a: 12, h: 'Find the difference between the two levels.' },
    { title: 'Motion corridor', q: 'A robot moves at 5 m/s and is 40 m away. The code is how many seconds it needs to arrive.', a: 8, h: 't = s / v.' },
    { title: 'Force hall', q: 'A heavy door has a mass of 30 kg and needs an acceleration of 0.5 m/s². The code is the force (N).', a: 15, h: 'F = m · a.' },
    { title: 'Energy tower', q: 'A 2 kg ball is at a height of 6 m. g = 10 N/kg. The code is its potential energy (J).', a: 120, h: 'E = m · g · h.' },
    { title: 'Electric shield', q: 'A charge of 18 C passed through a wire in 6 seconds. The code is the current (A).', a: 3, h: 'I = q / t.' },
  ],
  win: 'The door is open! You got out of the lab.',
};
