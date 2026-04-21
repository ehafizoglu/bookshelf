import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CreateShelfDto } from "./dto/create-shelf.dto";
import { PlaceBookDto } from "./dto/place-book.dto";
import { UpdateShelfLayoutDto } from "./dto/update-shelf-layout.dto";
import { UpdateShelfDto } from "./dto/update-shelf.dto";
import { ShelvesService } from "./shelves.service";

@ApiTags("shelves")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("shelves")
export class ShelvesController {
  constructor(private readonly shelvesService: ShelvesService) {}

  @Get()
  list(@CurrentUser() user: { sub: string }) {
    return this.shelvesService.list(user.sub);
  }

  @Post()
  create(@CurrentUser() user: { sub: string }, @Body() dto: CreateShelfDto) {
    return this.shelvesService.create(user.sub, dto);
  }

  @Patch(":shelfId")
  update(
    @CurrentUser() user: { sub: string },
    @Param("shelfId") shelfId: string,
    @Body() dto: UpdateShelfDto
  ) {
    return this.shelvesService.update(user.sub, shelfId, dto);
  }

  @Delete(":shelfId")
  remove(@CurrentUser() user: { sub: string }, @Param("shelfId") shelfId: string) {
    return this.shelvesService.remove(user.sub, shelfId);
  }

  @Post(":shelfId/place")
  place(
    @CurrentUser() user: { sub: string },
    @Param("shelfId") shelfId: string,
    @Body() dto: PlaceBookDto
  ) {
    return this.shelvesService.place(user.sub, shelfId, dto);
  }

  @Delete(":shelfId/slots/:userBookId")
  removeSlot(
    @CurrentUser() user: { sub: string },
    @Param("shelfId") shelfId: string,
    @Param("userBookId") userBookId: string
  ) {
    return this.shelvesService.removeSlot(user.sub, shelfId, userBookId);
  }

  @Patch(":shelfId/layout")
  updateLayout(
    @CurrentUser() user: { sub: string },
    @Param("shelfId") shelfId: string,
    @Body() dto: UpdateShelfLayoutDto
  ) {
    return this.shelvesService.updateLayout(user.sub, shelfId, dto);
  }
}
