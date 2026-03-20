type Turno = {
    id: number;
    nombre: string;
    telefono: string;
    dia: string;
    diaValue: string;
    horario: string;
};

let turnos: Turno[] = [
    {
        id: 1,
        nombre: "Lucas",
        telefono: "3584000001",
        dia: "Martes 25",
        diaValue: "martes-25",
        horario: "10:00",
    },
    {
        id: 2,
        nombre: "Martín",
        telefono: "3584000002",
        dia: "Jueves 27",
        diaValue: "jueves-27",
        horario: "16:00",
    },
];

export async function GET() {
    return new Response(JSON.stringify(turnos), {
        status: 200,
        headers: { "Content-Type": "application/json" },
    });
}

export async function POST(req: Request) {
    try {
        const data = await req.json();

        if (
            !data.nombre ||
            !data.telefono ||
            !data.dia ||
            !data.diaValue ||
            !data.horario
        ) {
            return new Response(
                JSON.stringify({ error: "Faltan datos para reservar." }),
                {
                    status: 400,
                    headers: { "Content-Type": "application/json" },
                }
            );
        }

        const yaExiste = turnos.some(
            (t) => t.diaValue === data.diaValue && t.horario === data.horario
        );

        if (yaExiste) {
            return new Response(
                JSON.stringify({ error: "Ese horario ya está ocupado." }),
                {
                    status: 400,
                    headers: { "Content-Type": "application/json" },
                }
            );
        }

        const nuevoTurno: Turno = {
            id: Date.now(),
            nombre: String(data.nombre).trim(),
            telefono: String(data.telefono).trim(),
            dia: String(data.dia).trim(),
            diaValue: String(data.diaValue).trim(),
            horario: String(data.horario).trim(),
        };

        turnos.push(nuevoTurno);

        return new Response(JSON.stringify(nuevoTurno), {
            status: 201,
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        console.error("Error en POST /api/turnos:", error);

        return new Response(
            JSON.stringify({ error: "Error interno al crear el turno." }),
            {
                status: 500,
                headers: { "Content-Type": "application/json" },
            }
        );
    }
}