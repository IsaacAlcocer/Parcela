/**
 * Mexico-specific financial seasons awareness.
 *
 * Maps calendar periods to culturally relevant financial events so the app
 * can surface actionable, contextual advice that resonates with Mexican users.
 */

export interface SeasonalContext {
  currentSeason: string;
  emoji: string;
  suggestion: string;
  upcomingEvent: string | null;
  budgetTip: string;
}

// ---- internal helpers ----

interface SeasonDefinition {
  season: string;
  emoji: string;
  suggestion: string;
  budgetTip: string;
}

function getSeasonForDate(month: number, day: number): SeasonDefinition {
  // month is 0-indexed (JS Date style)
  switch (month) {
    case 0: // January
      return {
        season: "Cuesta de Enero",
        emoji: "🏔️",
        suggestion:
          "Enero es el mes más apretado después de las fiestas. Enfócate en lo esencial y evita compras impulsivas mientras te recuperas.",
        budgetTip:
          "Revisa tus gastos de diciembre, identifica suscripciones que ya no uses y prioriza pagar deudas de tarjeta antes de que generen más intereses.",
      };

    case 1: // February
      if (day <= 20) {
        return {
          season: "San Valentín",
          emoji: "💝",
          suggestion:
            "Los regalos y cenas de San Valentín pueden salirse de control. Pon un tope de gasto antes de salir de compras.",
          budgetTip:
            "Una cena casera especial o un detalle hecho a mano puede ser igual de significativo sin comprometer tu presupuesto del mes.",
        };
      }
      return {
        season: "Cierre de Febrero",
        emoji: "📋",
        suggestion:
          "Buen momento para revisar cómo van tus metas financieras del año. Febrero corto = menos días para ajustar.",
        budgetTip:
          "Aprovecha que es un mes corto para hacer un mini-balance: ¿cuánto has ahorrado vs. tu meta?",
      };

    case 2: // March
      return {
        season: "Semana Santa",
        emoji: "🌴",
        suggestion:
          "Las vacaciones de Semana Santa están cerca. Si planeas viajar, reserva con anticipación para mejores precios.",
        budgetTip:
          "Crea un mini-fondo de vacaciones separado. Destina un porcentaje fijo en lugar de gastar con tarjeta y pagarlo después.",
      };

    case 3: // April
      if (day <= 20) {
        return {
          season: "Semana Santa",
          emoji: "🌴",
          suggestion:
            "Temporada de vacaciones de Semana Santa. Cuida los gastos de viaje, comidas fuera y entretenimiento.",
          budgetTip:
            "Lleva un registro diario de lo que gastas en vacaciones. Los gastos pequeños se acumulan rápido cuando estás de paseo.",
        };
      }
      return {
        season: "Día del Niño",
        emoji: "🧸",
        suggestion:
          "El 30 de abril es Día del Niño. Si tienes hijos, planea los regalos con tiempo para comparar precios.",
        budgetTip:
          "Experiencias como un paseo al parque o cocinar juntos pueden ser más memorables que un juguete caro.",
      };

    case 4: // May
      return {
        season: "Día de las Madres",
        emoji: "🌺",
        suggestion:
          "El 10 de mayo es una de las fechas de mayor gasto en México. Planea tu regalo y comida con anticipación.",
        budgetTip:
          "Los restaurantes suben precios y se saturan. Considera celebrar un día antes o hacer algo especial en casa sin sacrificar el detalle.",
      };

    case 5: // June
      return {
        season: "Día del Padre",
        emoji: "👔",
        suggestion:
          "El tercer domingo de junio es Día del Padre. Menos presión comercial que mayo, pero vale la pena presupuestar el detalle.",
        budgetTip:
          "Buen mes para hacer un corte a la mitad del año: revisa tu presupuesto, ajusta categorías y prepárate para regreso a clases.",
      };

    case 6: // July
      return {
        season: "Regreso a Clases",
        emoji: "📚",
        suggestion:
          "La temporada de regreso a clases arranca. Haz tu lista de útiles con tiempo y compara precios antes de comprar todo en un solo lugar.",
        budgetTip:
          "Revisa qué materiales del año pasado aún sirven. Compra lo esencial primero y deja lo complementario para después.",
      };

    case 7: // August
      return {
        season: "Regreso a Clases",
        emoji: "🎒",
        suggestion:
          "Mes fuerte de gastos escolares: inscripciones, uniformes, libros. Distribuye los pagos si puedes para no golpear tu quincena.",
        budgetTip:
          "Busca ferias de útiles escolares y aprovecha paquetes. Las compras en grupo con otros papás también ayudan a bajar costos.",
      };

    case 8: // September
      return {
        season: "Fiestas Patrias",
        emoji: "🇲🇽",
        suggestion:
          "Septiembre es mes de Fiestas Patrias y muchas reuniones. El pozole, los antojitos y las salidas se acumulan.",
        budgetTip:
          "Pon un presupuesto para celebraciones y cúmplelo. Cooperar con amigos para las fiestas divide el gasto sin perder la diversión.",
      };

    case 9: // October
      return {
        season: "Día de Muertos",
        emoji: "💀",
        suggestion:
          "La ofrenda, el pan de muerto, las flores... Día de Muertos es tradición, pero también un gasto. Planea tu ofrenda con presupuesto.",
        budgetTip:
          "Compra las flores de cempasúchil unos días antes del 1 de noviembre (son más baratas) y hornea tu propio pan de muerto si puedes.",
      };

    case 10: // November
      if (day <= 7) {
        return {
          season: "Día de Muertos",
          emoji: "🌼",
          suggestion:
            "Inicio de noviembre: cierra los gastos de Día de Muertos y empieza a prepararte para El Buen Fin.",
          budgetTip:
            "Haz una lista de lo que realmente necesitas antes de que llegue El Buen Fin. Las \"ofertas\" sólo son buenas si ya lo ibas a comprar.",
        };
      }
      return {
        season: "El Buen Fin",
        emoji: "🏷️",
        suggestion:
          "El Buen Fin está aquí. Las ofertas reales existen, pero también hay muchos precios inflados con \"descuento\". Compara antes de comprar.",
        budgetTip:
          "Usa comparadores de precios para verificar que el descuento es real. Evita los meses sin intereses si no puedes pagar el total antes de que termine la promoción.",
      };

    case 11: // December
      if (day <= 15) {
        return {
          season: "Aguinaldo",
          emoji: "🎄",
          suggestion:
            "Es temporada de aguinaldo. Antes de gastar, destina una parte a deudas y ahorro. El aguinaldo no es un bono para gastar, es parte de tu salario.",
          budgetTip:
            "Regla sugerida para el aguinaldo: 50% a deudas/ahorro, 30% a regalos y celebraciones, 20% para enero (que siempre pega fuerte).",
        };
      }
      return {
        season: "Posadas y Navidad",
        emoji: "🎁",
        suggestion:
          "Posadas, intercambios, cenas... diciembre es el mes más caro del año. Pon límites a tus intercambios y no te endeudes por regalos.",
        budgetTip:
          "Acuerda montos máximos para intercambios. Guarda un colchón para enero: las cuentas de tarjeta de crédito llegan en el peor momento.",
      };

    default:
      return {
        season: "Temporada regular",
        emoji: "📊",
        suggestion:
          "No hay una temporada financiera fuerte en este momento. Buen momento para revisar tu presupuesto y ahorrar.",
        budgetTip:
          "Aprovecha los meses tranquilos para fortalecer tu fondo de emergencia y adelantar pagos.",
      };
  }
}

/**
 * Looks ahead up to 30 days to find the next notable financial event.
 */
function getUpcomingEvent(date: Date): string | null {
  const month = date.getMonth();
  const day = date.getDate();

  // Major events as [month (0-indexed), day, name]
  const events: [number, number, string][] = [
    [1, 14, "San Valentín (14 de febrero)"],
    [3, 30, "Día del Niño (30 de abril)"],
    [4, 10, "Día de las Madres (10 de mayo)"],
    [8, 15, "Grito de Independencia (15 de septiembre)"],
    [10, 1, "Día de Muertos (1-2 de noviembre)"],
    [10, 20, "El Buen Fin (tercer fin de semana de noviembre)"],
    [11, 12, "Día de la Virgen de Guadalupe (12 de diciembre)"],
    [11, 25, "Navidad (25 de diciembre)"],
  ];

  for (const [eMonth, eDay, name] of events) {
    // Approximate difference in calendar days, good enough for 30-day lookahead
    const diffDays = estimateDaysBetween(month, day, eMonth, eDay);
    if (diffDays > 0 && diffDays <= 30) {
      return name;
    }
  }

  // Check wrap-around: late December looking ahead to January events
  if (month === 11 && day >= 15) {
    // San Valentín is ~45-60 days away, skip
    // But nothing in early Jan to flag
    return null;
  }

  return null;
}

function estimateDaysBetween(
  m1: number,
  d1: number,
  m2: number,
  d2: number
): number {
  // Rough estimate using 30.4 days per month
  const days1 = m1 * 30.4 + d1;
  const days2 = m2 * 30.4 + d2;
  return Math.round(days2 - days1);
}

// ---- public API ----

/**
 * Returns contextual, Mexico-specific financial season information
 * for the given date.
 */
export function getSeasonalContext(date: Date): SeasonalContext {
  const month = date.getMonth();
  const day = date.getDate();
  const season = getSeasonForDate(month, day);
  const upcomingEvent = getUpcomingEvent(date);

  return {
    currentSeason: season.season,
    emoji: season.emoji,
    suggestion: season.suggestion,
    upcomingEvent,
    budgetTip: season.budgetTip,
  };
}
