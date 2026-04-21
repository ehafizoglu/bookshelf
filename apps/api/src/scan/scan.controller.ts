import {
  Body,
  Controller,
  Get,
  Query,
  Post,
  UseGuards
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { ScanIsbnDto } from "./dto/scan-isbn.dto";
import { ScanService } from "./scan.service";

@ApiTags("scan")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("scan")
export class ScanController {
  constructor(private readonly scanService: ScanService) {}

  @Post("isbn")
  scan(@CurrentUser() user: { sub: string }, @Body() dto: ScanIsbnDto) {
    return this.scanService.scanIsbn(user.sub, dto.isbn);
  }

  @Get("search")
  search(@Query("query") query: string) {
    return this.scanService.search(query);
  }
}
