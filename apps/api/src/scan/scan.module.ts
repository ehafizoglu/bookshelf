import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { BooksModule } from "../books/books.module";
import { ExternalBooksService } from "./external-books.service";
import { ScanController } from "./scan.controller";
import { ScanService } from "./scan.service";

@Module({
  imports: [HttpModule, BooksModule],
  controllers: [ScanController],
  providers: [ScanService, ExternalBooksService]
})
export class ScanModule {}
