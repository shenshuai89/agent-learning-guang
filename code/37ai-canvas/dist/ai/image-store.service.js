"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImageStoreService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
let ImageStoreService = class ImageStoreService {
    constructor() {
        this.items = [];
    }
    list() {
        return [...this.items].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    add(record) {
        const item = {
            ...record,
            id: (0, node_crypto_1.randomUUID)(),
            createdAt: new Date().toISOString(),
        };
        this.items.unshift(item);
        return item;
    }
    remove(id) {
        const index = this.items.findIndex((item) => item.id === id);
        if (index === -1) {
            throw new common_1.NotFoundException(`Image record ${id} not found`);
        }
        this.items.splice(index, 1);
    }
};
exports.ImageStoreService = ImageStoreService;
exports.ImageStoreService = ImageStoreService = __decorate([
    (0, common_1.Injectable)()
], ImageStoreService);
//# sourceMappingURL=image-store.service.js.map