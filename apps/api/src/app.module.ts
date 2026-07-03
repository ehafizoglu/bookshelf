import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./auth/auth.module";
import { BooksModule } from "./books/books.module";
import { HealthModule } from "./health/health.module";
import { PrismaModule } from "./prisma.module";
import { RecommendationsModule } from "./recommendations/recommendations.module";
import { ScanModule } from "./scan/scan.module";
import { ShelvesModule } from "./shelves/shelves.module";
import { UsersModule } from "./users/users.module";
import { WishlistModule } from "./wishlist/wishlist.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    HealthModule,
    AuthModule,
    UsersModule,
    BooksModule,
    ShelvesModule,
    WishlistModule,
    ScanModule,
    RecommendationsModule
  ]
})
export class AppModule {}
