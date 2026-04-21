import { Module } from "@nestjs/common";
import { BooksModule } from "../books/books.module";
import { WishlistController } from "./wishlist.controller";
import { WishlistService } from "./wishlist.service";

@Module({
  imports: [BooksModule],
  controllers: [WishlistController],
  providers: [WishlistService]
})
export class WishlistModule {}
