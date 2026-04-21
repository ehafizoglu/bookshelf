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
import { CreateWishlistItemDto } from "./dto/create-wishlist-item.dto";
import { PurchaseWishlistItemDto } from "./dto/purchase-wishlist-item.dto";
import { UpdateWishlistItemDto } from "./dto/update-wishlist-item.dto";
import { WishlistService } from "./wishlist.service";

@ApiTags("wishlist")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("wishlist")
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  list(@CurrentUser() user: { sub: string }) {
    return this.wishlistService.list(user.sub);
  }

  @Post()
  create(@CurrentUser() user: { sub: string }, @Body() dto: CreateWishlistItemDto) {
    return this.wishlistService.create(user.sub, dto);
  }

  @Patch(":wishlistId")
  update(
    @CurrentUser() user: { sub: string },
    @Param("wishlistId") wishlistId: string,
    @Body() dto: UpdateWishlistItemDto
  ) {
    return this.wishlistService.update(user.sub, wishlistId, dto);
  }

  @Delete(":wishlistId")
  remove(@CurrentUser() user: { sub: string }, @Param("wishlistId") wishlistId: string) {
    return this.wishlistService.remove(user.sub, wishlistId);
  }

  @Post(":wishlistId/purchase")
  purchase(
    @CurrentUser() user: { sub: string },
    @Param("wishlistId") wishlistId: string,
    @Body() dto: PurchaseWishlistItemDto
  ) {
    return this.wishlistService.purchase(user.sub, wishlistId, dto);
  }
}
