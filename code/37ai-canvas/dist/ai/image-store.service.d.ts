import { ImageRecord } from './image-record.interface';
export declare class ImageStoreService {
    private readonly items;
    list(): ImageRecord[];
    add(record: Omit<ImageRecord, 'id' | 'createdAt'>): ImageRecord;
    remove(id: string): void;
}
