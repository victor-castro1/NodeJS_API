import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn} from "typeorm";                             // Decorators

import { ProductCategory } from "./Product_categories";                                                             // Localiza -> categoria (produtos)
import { ProductSituation } from "./Products_situations";                                                           // Localiza -> situação (produtos)

@Entity("products")                                                                                                 // Classe -> Product <> Tabela (sql )-> "produtcs"
export class Product {       

  @PrimaryGeneratedColumn()                                                                                         // PK para id -> como identificação
  id!: number;                                                                                                      

  @Column()
  name!: string;                                                                                                    // Nome do produto

  @Column({ unique: true })      
  slug!: string;                                                                                                    // Slug -> URL amigável para o produto                                                                                     

  @Column({ type: "text" })
  description!: string;

  @Column({ type: "decimal", precision: 10, scale: 2 })                                                             // Define o tipo de dado -> decimal, com precisão de 10 dígitos e 2 casas decimais 
  price!: number;                                                                                                   // Preço do produto

  @ManyToOne(() => ProductSituation,(situation) => situation.products, { nullable: false, onDelete: "CASCADE" })   // Relação: vários produto -> única situação
  @JoinColumn({ name: "productSituationId" })                                                                       // Chave FK -> referencia outra tabela
  situation!: ProductSituation;                                                                                     // Exibe -> situação do produto

  @ManyToOne(() => ProductCategory,(category) => category.products, { nullable: false, onDelete: "CASCADE" })      // Relação: vários produto -> única categoria
  @JoinColumn({ name: "productCategoryId" })                                                                        // Chave FK -> referencia outra tabela
  category!: ProductCategory;                                                                                       // Exibe categoria do produto

  @Column({type: "timestamp",default: () => "CURRENT_TIMESTAMP"})
  createdAt!: Date;

  @Column({type: "timestamp",default: () => "CURRENT_TIMESTAMP",onUpdate: "CURRENT_TIMESTAMP"})
  updatedAt!: Date;
}