import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, BeforeInsert, BeforeUpdate } from "typeorm"
import { Situation } from "./Situations";
import bcrypt from "bcryptjs";

@Entity('users')
export class User {
    @PrimaryGeneratedColumn()
    id!: number;                                                            // Chave primária (PK) -> identificação do usuário

    @Column()
    name!: string;                                                          // Nome do usuário  

    @Column({ unique: true })
    email!: string;                                                         // E-mail do usuário -> único (não pode repetir)

    @Column()
    password!: string;                                                      // Senha do usuário -> não pode ser nula

    @Column({ type: "varchar", length: 255, unique: true, nullable: true })
    recoveryPassword!: string | null;                                       // Token de recuperação de senha -> único (não pode repetir)

    @ManyToOne(() => Situation, (situation) => situation.users, { nullable: false, onDelete: "CASCADE" })
    @JoinColumn({ name: "situationId" })
    situation!: Situation;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt!: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt!: Date;

    @BeforeInsert()
    @BeforeUpdate()
    async hashPassword(): Promise<void> {
        if (this.password) {
            this.password = await bcrypt.hash(this.password, 10)
        }
    }

    // Método para verificar se a senha fornecida corresponde à senha armazenada no banco de dados
    async comparePassword(password: string): Promise<boolean> {
        return bcrypt.compare(password, this.password);
    }
}