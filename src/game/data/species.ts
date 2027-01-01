import type { Species, SpeciesId, SpeciesStageInfo, Stage } from '../types.ts'

/** Definición estática de las 3 especies iniciales indexada por su identificador. */
export const SPECIES: Readonly<Record<SpeciesId, Species>> = {
  bulbasaur: {
    id: 'bulbasaur',
    name: 'Bulbasaur',
    type: 'plant',
    description:
      'Criatura cuadrúpeda verde azulada con un bulbo vegetal en el lomo que crece con ella.',
    baseStats: {
      hp: 32,
      attack: 23,
      defense: 24,
      speed: 21,
    },
    statGrowth: {
      hp: 4,
      attack: 3,
      defense: 3,
      speed: 2,
    },
    stages: {
      1: {
        name: 'Bulbasaur',
        description:
          'Criatura cuadrúpeda verde azulada con un bulbo vegetal en el lomo que crece con ella.',
        minLevel: 1,
      },
      2: {
        name: 'Ivysaur',
        description:
          'El bulbo de su lomo se abre en un capullo rosado rodeado de hojas anchas que absorben la luz.',
        minLevel: 16,
      },
      3: {
        name: 'Venusaur',
        description:
          'Una gran flor tropical corona su lomo y desprende un aroma cálido que calma a quienes la rodean.',
        minLevel: 36,
      },
      4: {
        name: 'Mega-Venusaur',
        description:
          'Una flor gigantesca cubre su lomo sobre un tronco robusto, y otra más pequeña le brota en la frente.',
        minLevel: 70,
      },
    },
  },
  charmander: {
    id: 'charmander',
    name: 'Charmander',
    type: 'fire',
    description:
      'Pequeño lagarto bípedo naranja con una llama viva ardiendo en la punta de la cola.',
    baseStats: {
      hp: 26,
      attack: 28,
      defense: 19,
      speed: 27,
    },
    statGrowth: {
      hp: 3,
      attack: 4,
      defense: 2,
      speed: 3,
    },
    stages: {
      1: {
        name: 'Charmander',
        description:
          'Pequeño lagarto bípedo naranja con una llama viva ardiendo en la punta de la cola.',
        minLevel: 1,
      },
      2: {
        name: 'Charmeleon',
        description:
          'Lagarto rojizo más ágil y corpulento, con garras afiladas y una llama más intensa en la cola.',
        minLevel: 16,
      },
      3: {
        name: 'Charizard',
        description:
          'Dragón alado de color naranja brillante capaz de surcar el cielo y lanzar llamaradas abrasadoras.',
        minLevel: 36,
      },
      4: {
        name: 'Mega-Charizard',
        description:
          'Dragón negro de alas azules, con llamas azules tan intensas que le salen por los lados de la boca.',
        minLevel: 70,
      },
    },
  },
  squirtle: {
    id: 'squirtle',
    name: 'Squirtle',
    type: 'water',
    description:
      'Pequeña tortuga azul bípeda con caparazón marrón resistente y cola en espiral.',
    baseStats: {
      hp: 30,
      attack: 21,
      defense: 29,
      speed: 20,
    },
    statGrowth: {
      hp: 4,
      attack: 2,
      defense: 4,
      speed: 2,
    },
    stages: {
      1: {
        name: 'Squirtle',
        description:
          'Pequeña tortuga azul bípeda con caparazón marrón resistente y cola en espiral.',
        minLevel: 1,
      },
      2: {
        name: 'Wartortle',
        description:
          'Tortuga azul oscuro con orejas y cola peludas de tonos claros que la ayudan a nadar con precisión.',
        minLevel: 16,
      },
      3: {
        name: 'Blastoise',
        description:
          'Enorme tortuga acorazada con dos cañones de agua a presión ocultos en su robusto caparazón.',
        minLevel: 36,
      },
      4: {
        name: 'Mega-Blastoise',
        description:
          'Tortuga colosal con un enorme cañón en el caparazón y otro más pequeño en cada brazo.',
        minLevel: 70,
      },
    },
  },
}

/** Lista ordenada de especies disponibles al elegir inicial (planta, fuego y agua). */
export const SPECIES_LIST: readonly Species[] = [
  SPECIES.bulbasaur,
  SPECIES.charmander,
  SPECIES.squirtle,
]

/** Devuelve la definición estática de una especie a partir de su identificador. */
export function getSpecies(speciesId: SpeciesId): Species {
  return SPECIES[speciesId]
}

/** Devuelve la información de una fase evolutiva concreta de una especie. */
export function getSpeciesStage(
  speciesId: SpeciesId,
  stage: Stage,
): SpeciesStageInfo {
  return SPECIES[speciesId].stages[stage]
}
