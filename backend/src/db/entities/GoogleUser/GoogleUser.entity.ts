// @ts-nocheck
import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { GoogleUserRecord } from "./GoogleUserRecord.entity.js";
import { DeathCharityMember } from "../DeathCharity/DeathCharityMember.entity.js";
import {
  encryptField,
  decryptField,
} from "../../../helpers/cryptoHelper.js";

@Entity("googleuser")
export class GoogleUser {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column("varchar", { length: 255, nullable: true })
    name?: string;

    @Column("varchar", { length: 255, nullable: true })
    email?: string;

    @Column("varchar", { length: 255, nullable: true })
    picture?: string;

    @OneToMany(() => GoogleUserRecord, (records) => records.googleuser)
    records?: GoogleUserRecord[] | [];

    // Copied from the kariah registration (deathCharityMember.registerKariah).
    // Same encryption as DeathCharityMember.icnumber/phone.
    @Column("varchar", {
      length: 255,
      nullable: true,
      transformer: {
        to: (value?: string | null) => (value ? encryptField(value) : value),
        from: (value?: string | null) => (value ? decryptField(value) : value),
      },
    })
    icnumber?: string | null;

    // hashForSearch(icnumber), set explicitly by registerKariah. No
    // @BeforeUpdate hook: saving a row loaded with a partial select would
    // recompute it from an unloaded icnumber and wipe it.
    @Column("varchar", { length: 64, nullable: true })
    icnumberhash?: string | null;

    @Column("varchar", {
      length: 255,
      nullable: true,
      transformer: {
        to: (value?: string | null) => (value ? encryptField(value) : value),
        from: (value?: string | null) => (value ? decryptField(value) : value),
      },
    })
    phone?: string | null;

    // Set by the user from Settings > Account (google.updateMyProfile).
    // "text" like DeathCharityMember.address: the encrypted value is ~1.4x
    // the plaintext plus a prefix, which would overflow a varchar(255).
    @Column("text", {
      nullable: true,
      transformer: {
        to: (value?: string | null) => (value ? encryptField(value) : value),
        from: (value?: string | null) => (value ? decryptField(value) : value),
      },
    })
    address?: string | null;

    // The kariah member this account registered as.
    @Index()
    @Column("integer", { nullable: true })
    deathCharityMemberId?: number | null;

    @ManyToOne(() => DeathCharityMember, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "deathCharityMemberId" })
    deathCharityMember?: DeathCharityMember | null;

    @CreateDateColumn({ name: "createdat" })
    createdat!: Date;
}
