import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EstadoReserva } from '../common/enums/estado-reserva.enum';
import { EventosService } from '../eventos/eventos.service';
import { UsuariosService } from '../usuarios/usuarios.service';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { Reserva } from './entities/reserva.entity';

@Injectable()
export class ReservasService {
  constructor(
    @InjectRepository(Reserva)
    private readonly reservaRepository: Repository<Reserva>,
    private readonly eventosService: EventosService,
    private readonly usuariosService: UsuariosService,
  ) {}

  async create(
    createReservaDto: CreateReservaDto,
    usuarioId: number,
  ): Promise<Reserva> {
    const cantidadPersonas = createReservaDto.cantidadPersonas ?? 1;
    const evento = await this.eventosService.findOne(createReservaDto.eventoId);

    if (!evento.activo) {
      throw new BadRequestException(
        'El evento no está disponible para reservas',
      );
    }

    if (evento.cupos < cantidadPersonas) {
      throw new BadRequestException(
        `No hay suficientes cupos disponibles. Cupos restantes: ${evento.cupos}`,
      );
    }

    const usuario = await this.usuariosService.findOne(usuarioId);
    await this.eventosService.descontarCupos(evento, cantidadPersonas);

    const codigo = `RES-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const reserva = this.reservaRepository.create({
      codigo,
      cantidadPersonas,
      estado: EstadoReserva.CONFIRMADA,
      evento,
      usuario,
    });

    return this.reservaRepository.save(reserva);
  }

  async findAll(): Promise<Reserva[]> {
    return this.reservaRepository.find({
      relations: { usuario: true, evento: true },
      order: { id: 'DESC' },
    });
  }
}
