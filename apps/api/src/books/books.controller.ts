import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Param,
  Post,
  Query,
  UseGuards
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { BooksService } from "./books.service";
import { CreateBookDto } from "./dto/create-book.dto";
import { SearchBooksDto } from "./dto/search-books.dto";
import { UpdateOwnedBookDto } from "./dto/update-owned-book.dto";

@ApiTags("books")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("books")
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @Get()
  list(@CurrentUser() user: { sub: string }) {
    return this.booksService.listUserBooks(user.sub);
  }

  @Get("search")
  search(
    @CurrentUser() user: { sub: string },
    @Query() query: SearchBooksDto
  ) {
    return this.booksService.searchCollection(user.sub, query);
  }

  @Post()
  create(@CurrentUser() user: { sub: string }, @Body() dto: CreateBookDto) {
    return this.booksService.createOwnedBook(user.sub, dto);
  }

  @Patch(":userBookId")
  update(
    @CurrentUser() user: { sub: string },
    @Param("userBookId") userBookId: string,
    @Body() dto: UpdateOwnedBookDto
  ) {
    return this.booksService.updateOwnedBook(user.sub, userBookId, dto);
  }

  @Delete(":userBookId")
  remove(@CurrentUser() user: { sub: string }, @Param("userBookId") userBookId: string) {
    return this.booksService.removeOwnedBook(user.sub, userBookId);
  }
}
