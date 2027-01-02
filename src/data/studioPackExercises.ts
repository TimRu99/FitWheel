import { Exercise, MuscleGroup, SplitDay } from '../types';

type ValidSplitTag = Exclude<SplitDay, 'custom'>;

function buildSplitTags(primary: MuscleGroup): ValidSplitTag[] {
  const tags = new Set<ValidSplitTag>(['full']);
  if (primary === 'chest' || primary === 'shoulders' || primary === 'triceps') tags.add('push');
  if (primary === 'back' || primary === 'biceps') tags.add('pull');
  if (
    primary === 'quads' ||
    primary === 'hamstrings' ||
    primary === 'glutes' ||
    primary === 'calves'
  ) {
    tags.add('legs');
    tags.add('lower');
  }
  if (
    primary === 'chest' ||
    primary === 'back' ||
    primary === 'shoulders' ||
    primary === 'biceps' ||
    primary === 'triceps'
  ) {
    tags.add('upper');
  }
  if (primary === 'chest') {
    tags.add('chest');
    tags.add('chest_triceps');
  }
  if (primary === 'triceps') {
    tags.add('arms');
    tags.add('chest_triceps');
  }
  if (primary === 'back') {
    tags.add('back');
    tags.add('back_biceps');
  }
  if (primary === 'biceps') {
    tags.add('arms');
    tags.add('back_biceps');
  }
  if (primary === 'shoulders') {
    tags.add('shoulders');
    tags.add('shoulders_core');
  }
  if (primary === 'core') {
    tags.add('core');
    tags.add('shoulders_core');
  }
  return Array.from(tags);
}

interface StudioSeed {
  id: string;
  name: string;
  muscleGroups: MuscleGroup[];
  equipment: Exercise['equipment'];
  instructions: string[];
}

const SEEDS: StudioSeed[] = [
  // Beine (6)
  {
    id: 'pendulum-squat',
    name: 'Pendulum Squat',
    muscleGroups: ['quads', 'glutes'],
    equipment: 'machine',
    instructions: [
      'Positioniere deine Schultern fest unter den Polstern und stelle die Füße mittig bis tief auf die Fußplatte.',
      'Löse die Sicherung und senke dich langsam und kontrolliert so tief wie möglich ab.',
      'Halte den Rücken durchgehend am Polster und drücke dich kraftvoll über den ganzen Fuß wieder nach oben.',
      'Lass die Knie oben minimal gebeugt und starte direkt die nächste Wiederholung.',
    ],
  },
  {
    id: 'belt-squat',
    name: 'Belt Squat',
    muscleGroups: ['quads', 'glutes'],
    equipment: 'machine',
    instructions: [
      'Lege den Gürtel stabil um die Hüfte, hake ihn am Hebelarm ein und stelle dich schulterbreit auf die Plattform.',
      'Hebe das Gewicht an, löse den Sicherungshebel und halte dich leicht an den vorderen Griffen fest.',
      'Beuge Knie und Hüfte kontrolliert, bis die Oberschenkel mindestens parallel zur Plattform stehen.',
      'Drücke dich sauber über die Beine zurück in den Stand ohne den unteren Rücken einzurunden.',
    ],
  },
  {
    id: 'reverse-hack-squat',
    name: 'Reverse Hack Squat',
    muscleGroups: ['glutes', 'hamstrings', 'quads'],
    equipment: 'machine',
    instructions: [
      'Stelle dich mit dem Gesicht zum Rückenpolster in die Hack-Squat-Maschine und platziere die Schultern unter den Polstern.',
      'Setze die Füße stabil auf die Plattform und löse die Sicherung.',
      'Schiebe die Hüfte kontrolliert weit nach hinten und beuge die Knie, während der Oberkörper stabil bleibt.',
      'Drücke dich aus Gesäß und Beinen explosiv wieder nach oben in die Ausgangsposition.',
    ],
  },
  {
    id: 'leg-press-calf-raise',
    name: 'Wadenpresse an der Beinpresse',
    muscleGroups: ['calves'],
    equipment: 'machine',
    instructions: [
      'Setze dich in die Beinpresse und platziere nur die Fußballen stabil an der unteren Kante der Platte.',
      'Drücke das Gewicht mit fast gestreckten Knien (nicht komplett durchdrücken) aus der Sicherung.',
      'Lasse die Fersen langsam so weit wie möglich nach hinten absinken, bis du eine volle Dehnung in den Waden spürst.',
      'Drücke die Platte über die Zehenspitzen kräftig nach vorne und halte die Spannung oben kurz.',
    ],
  },
  {
    id: 'glute-kickback-machine',
    name: 'Glute-Kickback-Maschine',
    muscleGroups: ['glutes', 'hamstrings'],
    equipment: 'machine',
    instructions: [
      'Stütze deine Unterarme stabil auf dem Polster ab und stelle das Arbeitsbein an die Kickback-Platte bzw. Rolle.',
      'Spanne deinen Rumpf an, damit der untere Rücken nicht ins Hohlkreuz fällt.',
      'Drücke das Bein kontrolliert nach hinten und oben, bis das Gesäß maximal angespannt ist.',
      'Führe das Bein langsam wieder nach vorne zurück und wechsle nach dem Satz die Seite.',
    ],
  },
  {
    id: 'sissy-squat-machine',
    name: 'Sissy-Squat-Maschine',
    muscleGroups: ['quads'],
    equipment: 'machine',
    instructions: [
      'Fixiere deine Knöchel unter den Rollen und lehne die Waden fest gegen das hintere Polster.',
      'Halte den Oberkörper aufrecht, kreuze die Arme vor der Brust und spanne den Bauch an.',
      'Beuge die Knie und setze die Hüfte langsam nach hinten ab, bis die Oberschenkel parallel zum Boden sind.',
      'Drücke dich kontrolliert über die Oberschenkelvorderseite wieder zurück in den aufrechten Stand.',
    ],
  },

  // Brust (5)
  {
    id: 'incline-plate-chest-press',
    name: 'Schrägbank-Brustpresse (Plate-Loaded)',
    muscleGroups: ['chest', 'shoulders', 'triceps'],
    equipment: 'machine',
    instructions: [
      'Stelle den Sitz so ein, dass die Griffe auf Höhe deiner oberen bis mittleren Brust liegen.',
      'Ziehe die Schulterblätter zusammen ins Polster und umgreife die Griffe stabil.',
      'Drücke beide Hebelarme kontrolliert schräg nach vorne oben, bis die Arme fast gestreckt sind.',
      'Senke das Gewicht langsam zurück in eine tiefe Brustdehnung, ohne dass die Schultern nach vorne wandern.',
    ],
  },
  {
    id: 'decline-machine-chest-press',
    name: 'Negativ-Brustpresse (Maschine)',
    muscleGroups: ['chest', 'triceps', 'shoulders'],
    equipment: 'machine',
    instructions: [
      'Setze dich aufrecht ins Polster und stelle die Sitzhöhe so ein, dass die Griffe auf Höhe der unteren Brust liegen.',
      'Halte Brustkorb stolz und Schultern tief nach hinten gezogen.',
      'Drücke die Griffe kraftvoll nach vorne unten zusammen und spanne die untere Brust bewusst an.',
      'Führe die Hebel langsam und kontrolliert zurück in die Startposition.',
    ],
  },
  {
    id: 'low-to-high-cable-fly',
    name: 'Kabel-Flys von unten',
    muscleGroups: ['chest', 'shoulders'],
    equipment: 'cable',
    instructions: [
      'Stelle beide Kabelzüge ganz nach unten, greife die Einhandgriffe und mache einen stabilen Schritt nach vorne.',
      'Halte die Ellenbogen leicht gebeugt und die Brust aufgerichtet.',
      'Führe beide Arme in einem weiten Bogen schräg nach vorne oben zusammen, bis sich die Hände auf Schlüsselbeinhöhe treffen.',
      'Senke die Arme langsam und kontrolliert zurück in die seitliche Dehnung.',
    ],
  },
  {
    id: 'high-to-low-cable-fly',
    name: 'Kabel-Flys von oben',
    muscleGroups: ['chest'],
    equipment: 'cable',
    instructions: [
      'Stelle beide Rollen ganz nach oben, greife die Griffe und lehne dich im Ausfallschritt leicht nach vorne.',
      'Starte mit weit geöffneten, leicht gebeugten Armen auf Schulterhöhe.',
      'Ziehe beide Griffe in einem Bogen nach vorne unten vor deine Hüfte zusammen und drücke die Brust fest an.',
      'Öffne die Arme langsam und kontrolliert zurück in die Ausgangsposition.',
    ],
  },
  {
    id: 'dumbbell-squeeze-press',
    name: 'Kurzhantel-Squeeze-Press',
    muscleGroups: ['chest', 'triceps', 'shoulders'],
    equipment: 'dumbbell',
    instructions: [
      'Lege dich auf eine Flachbank und drücke zwei Kurzhanteln im neutralen Griff fest aneinander über deiner Brust.',
      'Halte während der gesamten Bewegung aktiv Druck zwischen beiden Hanteln aufrecht.',
      'Drücke die aneinandergepressten Hanteln kontrolliert gerade nach oben in die Streckung.',
      'Senke sie langsam wieder bis knapp über die Brust ab, ohne den Druck gegeneinander zu verlieren.',
    ],
  },

  // Rücken (6)
  {
    id: 'chest-supported-tbar-row',
    name: 'Brustgestütztes T-Bar-Rudern',
    muscleGroups: ['back', 'biceps'],
    equipment: 'machine',
    instructions: [
      'Lege dich mit der Brust stabil auf das schräge Polster und stelle die Füße fest auf die Fußstützen.',
      'Greife die T-Bar-Griffe (weit für den oberen Rücken oder eng für den Lat) und hebe den Hebel an.',
      'Ziehe die Ellenbogen kraftvoll nach hinten oben und drücke die Schulterblätter zusammen.',
      'Senke das Gewicht langsam in die volle Streckung ab, ohne dass sich die Brust vom Polster löst.',
    ],
  },
  {
    id: 'plate-loaded-high-row',
    name: 'High Row (Plate-Loaded)',
    muscleGroups: ['back', 'biceps'],
    equipment: 'machine',
    instructions: [
      'Setze dich mit der Brust ans Polster und stelle die Sitzhöhe so ein, dass du die oberen Griffe gestreckt erreichst.',
      'Ziehe die Schultern aktiv nach unten weg von den Ohren.',
      'Ziehe beide Hebelarme kontrolliert schräg nach unten hinten bis auf Brust-/Rippenhöhe.',
      'Lasse die Arme langsam wieder nach oben in den vollen Lat-Stretch zurückführen.',
    ],
  },
  {
    id: 'plate-loaded-low-row',
    name: 'Low Row (Plate-Loaded)',
    muscleGroups: ['back', 'biceps'],
    equipment: 'machine',
    instructions: [
      'Setze dich stabil an das Brustpolster, Füße fest auf den Stützen, und greife die tiefen Griffe mit gestreckten Armen.',
      'Halte den Oberkörper ruhig und die Brust am Polster.',
      'Ziehe die Ellenbogen eng am Körper weit nach hinten Richtung Hüfte und spanne den Rücken stark an.',
      'Führe die Griffe langsam wieder nach vorne in die vollständige Dehnung.',
    ],
  },
  {
    id: 'single-arm-cable-lat-pulldown',
    name: 'Einarmiger Latzug am Kabel',
    muscleGroups: ['back', 'biceps'],
    equipment: 'cable',
    instructions: [
      'Befestige einen Einhandgriff am oberen Kabelzug und knie dich stabil vor den Turm.',
      'Strecke den Arbeitsarm weit nach oben in den vollen Lat-Stretch aus.',
      'Ziehe den Ellenbogen eng am Körper kontrolliert nach unten Richtung Hüfte.',
      'Lasse das Gewicht langsam wieder nach oben ziehen und wechsle nach dem Satz die Seite.',
    ],
  },
  {
    id: 'seated-cable-row-close',
    name: 'Kabel-Rudern sitzend (eng)',
    muscleGroups: ['back', 'biceps'],
    equipment: 'cable',
    instructions: [
      'Setze dich aufrecht an den Ruderzug, Füße auf die Platten, Knie leicht gebeugt und greife den engen V-Griff.',
      'Halte den Rücken gerade und die Brust aufgerichtet.',
      'Ziehe den Griff kontrolliert zum unteren Bauch, während die Ellenbogen eng am Körper nach hinten gehen.',
      'Strecke die Arme langsam wieder nach vorne aus, ohne mit dem unteren Rücken einzurunden.',
    ],
  },
  {
    id: 'single-arm-cable-row',
    name: 'Einarmiges Kabel-Rudern',
    muscleGroups: ['back', 'biceps'],
    equipment: 'cable',
    instructions: [
      'Stelle die Rolle auf Bauch- bis Brusthöhe ein, greife den Einhandgriff und nimm einen stabilen Stand ein.',
      'Lasse den Arbeitsarm nach vorne in die volle Schulterblatt-Dehnung gleiten.',
      'Ziehe den Griff eng an deiner Seite nach hinten bis zur Hüfte und halte die Spannung kurz.',
      'Führe den Arm kontrolliert zurück und wiederhole anschließend mit der anderen Seite.',
    ],
  },

  // Schultern & Arme (7)
  {
    id: 'plate-loaded-shoulder-press',
    name: 'Schulterpresse (Plate-Loaded)',
    muscleGroups: ['shoulders', 'triceps'],
    equipment: 'machine',
    instructions: [
      'Stelle den Sitz so ein, dass die Griffe beim Start knapp auf Schulter- bis Kinnhöhe liegen.',
      'Drücke Rücken und Kopf stabil an das Polster und umgreife die Griffe fest.',
      'Drücke beide Hebelarme kontrolliert senkrecht nach oben, ohne die Ellenbogen komplett einzurasten.',
      'Senke das Gewicht langsam wieder auf Schulterhöhe ab.',
    ],
  },
  {
    id: 'behind-back-cable-lateral-raise',
    name: 'Kabel-Seitheben hinter dem Rücken',
    muscleGroups: ['shoulders'],
    equipment: 'cable',
    instructions: [
      'Stelle die Rolle ganz nach unten, stelle dich seitlich zum Turm und führe das Kabel hinter deinem Gesäß vorbei zur äußeren Hand.',
      'Stehe aufrecht und halte den Arm leicht gebeugt in leichter Vorspannung.',
      'Hebe den Arm seitlich kontrolliert bis auf Schulterhöhe an (Ellenbogen führt die Bewegung).',
      'Senke den Arm langsam wieder vor/hinter die Hüfte ab und wechsle danach die Seite.',
    ],
  },
  {
    id: 'cable-reverse-fly',
    name: 'Reverse Butterfly am Kabelzug',
    muscleGroups: ['shoulders', 'back'],
    equipment: 'cable',
    instructions: [
      'Stelle beide Kabel auf Schulterhöhe ein und greife überkreuz – rechte Hand ans linke Kabel, linke Hand ans rechte.',
      'Stehe stabil in der Mitte mit leicht gebeugten Armen vor der Brust.',
      'Ziehe beide Arme weit nach außen hinten auf Schulterhöhe auseinander und spanne die hintere Schulter an.',
      'Führe die Hände langsam und kontrolliert wieder überkreuz nach vorne zurück.',
    ],
  },
  {
    id: 'bayesian-cable-curl',
    name: 'Bayesian Kabel-Curl',
    muscleGroups: ['biceps'],
    equipment: 'cable',
    instructions: [
      'Stelle die Rolle ganz nach unten, greife den Einhandgriff und drehe dich mit dem Rücken zum Kabelturm.',
      'Mache einen Schritt nach vorne, sodass dein gestreckter Oberarm leicht hinter dem Körper gedehnt wird.',
      'Halte den Ellenbogen stabil hinten und curle den Unterarm kontrolliert bis zur vollen Bizeps-Kontraktion hoch.',
      'Senke den Arm langsam wieder ganz zurück in die tiefe Dehnung.',
    ],
  },
  {
    id: 'cable-rope-hammer-curl',
    name: 'Kabel-Hammercurl mit Seil',
    muscleGroups: ['biceps'],
    equipment: 'cable',
    instructions: [
      'Befestige das Seil am unteren Kabelzug und greife beide Enden im neutralen Griff (Daumen zeigen nach oben).',
      'Halte die Ellenbogen fest und ruhig an den Körperseiten.',
      'Curle beide Unterarme kontrolliert nach oben Richtung Schultern und halte oben kurz die Spannung.',
      'Senke das Seil langsam wieder ab, bis die Arme vollständig gestreckt sind.',
    ],
  },
  {
    id: 'overhead-cable-tricep-extension',
    name: 'Überkopf-Trizepsdrücken am Kabel (Seil)',
    muscleGroups: ['triceps'],
    equipment: 'cable',
    instructions: [
      'Stelle die Rolle auf Hüfthöhe, greife das Seil und drehe dich im stabilen Ausfallschritt vom Turm weg.',
      'Bringe die Hände hinter den Kopf, Ellenbogen zeigen nach vorne oben.',
      'Strecke beide Arme kraftvoll nach vorne oben aus und ziehe die Seilenden am Ende leicht auseinander.',
      'Beuge die Ellenbogen kontrolliert zurück in die tiefe Trizeps-Dehnung hinter dem Kopf.',
    ],
  },
  {
    id: 'katana-cable-tricep-extension',
    name: 'Katana Trizeps-Extension am Kabel',
    muscleGroups: ['triceps'],
    equipment: 'cable',
    instructions: [
      'Stelle beide Kabel am Doppelturm ganz nach unten und stehe mit dem Rücken zum Turm.',
      'Greife die Kabelenden überkreuz hinter dem Rücken und bringe die Hände hinter deine Schultern (wie zwei Schwerter).',
      'Strecke beide Arme sauber schräg nach oben außen in eine V-Position aus.',
      'Führe die Hände langsam hinter die Schultern zurück in die volle Dehnung des langen Trizepskopfes.',
    ],
  },

  // Core (2)
  {
    id: 'kneeling-cable-crunch',
    name: 'Kabel-Crunch kniend',
    muscleGroups: ['core'],
    equipment: 'cable',
    instructions: [
      'Befestige das Seil am oberen Kabelzug, knie dich auf eine Matte und halte die Seilenden stabil neben deinen Schläfen.',
      'Halte Hüfte und Oberschenkel während der gesamten Übung unbeweglich.',
      'Rolle die Wirbelsäule bewusst ein und ziehe die Ellenbogen Richtung Oberschenkel, während du ausatmest.',
      'Richte den Oberkörper kontrolliert wieder auf, ohne die Spannung im Bauch zu verlieren.',
    ],
  },
  {
    id: 'torso-rotation-machine',
    name: 'Torso-Rotation an der Maschine',
    muscleGroups: ['core'],
    equipment: 'machine',
    instructions: [
      'Knie oder setze dich in die Maschine, drücke die Brust fest an das vordere Polster und greife die seitlichen Griffe.',
      'Stelle die Startposition so ein, dass die seitliche Bauchmuskulatur leicht vorgedehnt ist.',
      'Drehe das untere Polster kontrolliert über die schrägen Bauchmuskeln zur Gegenseite, während der Oberkörper fixiert bleibt.',
      'Führe das Gewicht langsam zurück und trainiere anschließend die andere Seite.',
    ],
  },
];

export const STUDIO_PACK_EXERCISES: Exercise[] = SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  muscleGroups: s.muscleGroups,
  splitTags: buildSplitTags(s.muscleGroups[0]),
  equipment: s.equipment,
  category: 'strength',
  isBlocked: false,
  imageStart: `local:${s.id}-start`,
  imagePeak: `local:${s.id}-peak`,
  instructions: s.instructions,
}));
