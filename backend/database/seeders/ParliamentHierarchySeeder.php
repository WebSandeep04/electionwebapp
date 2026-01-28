<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\LokSabha;
use App\Models\VidhanSabha;
use App\Models\Block;
use App\Models\Panchayat;
use App\Models\Village;
use App\Models\Booth;

class ParliamentHierarchySeeder extends Seeder
{
    /**
     * Seed a minimal but complete parliamentary hierarchy:
     * LokSabha -> VidhanSabha -> Block -> Panchayat -> Village -> Booth
     */
    public function run(): void
    {
        // Lok Sabha
        $ls = LokSabha::firstOrCreate(
            ['loksabha_name' => 'Kanpur Lok Sabha'],
            ['status' => '1']
        );

        // Vidhan Sabhas under Lok Sabha
        $vs1 = VidhanSabha::firstOrCreate(
            ['loksabha_id' => $ls->id, 'vidhansabha_name' => 'Kanpur Vidhan Sabha'],
            ['vidhan_status' => '1']
        );
        $vs2 = VidhanSabha::firstOrCreate(
            ['loksabha_id' => $ls->id, 'vidhansabha_name' => 'Kalyanpur Vidhan Sabha'],
            ['vidhan_status' => '1']
        );

        // Blocks under Vidhan Sabhas
        $b1 = Block::firstOrCreate(
            ['loksabha_id' => $ls->id, 'vidhansabha_id' => $vs1->id, 'block_name' => 'Block A'],
            ['block_status' => '1']
        );
        $b2 = Block::firstOrCreate(
            ['loksabha_id' => $ls->id, 'vidhansabha_id' => $vs2->id, 'block_name' => 'Block B'],
            ['block_status' => '1']
        );

        // Panchayats under Blocks
        $p1 = Panchayat::firstOrCreate(
            [
                'loksabha_id' => $ls->id,
                'vidhansabha_id' => $vs1->id,
                'block_id' => $b1->id,
                'panchayat_name' => 'Panchayat Alpha',
            ],
            ['panchayat_status' => '1']
        );
        $p2 = Panchayat::firstOrCreate(
            [
                'loksabha_id' => $ls->id,
                'vidhansabha_id' => $vs2->id,
                'block_id' => $b2->id,
                'panchayat_name' => 'Panchayat Beta',
            ],
            ['panchayat_status' => '1']
        );

        // Villages under Panchayats
        $v1 = Village::firstOrCreate(
            [
                'loksabha_id' => $ls->id,
                'vidhansabha_id' => $vs1->id,
                'block_id' => $b1->id,
                'panchayat_id' => $p1->id,
                'village_name' => 'Village One',
            ],
            ['village_status' => '1']
        );
        $v2 = Village::firstOrCreate(
            [
                'loksabha_id' => $ls->id,
                'vidhansabha_id' => $vs2->id,
                'block_id' => $b2->id,
                'panchayat_id' => $p2->id,
                'village_name' => 'Village Two',
            ],
            ['village_status' => '1']
        );

        // Booths under Villages
        Booth::firstOrCreate(
            [
                'loksabha_id' => $ls->id,
                'vidhansabha_id' => $vs1->id,
                'block_id' => $b1->id,
                'panchayat_id' => $p1->id,
                'village_id' => $v1->id,
                'booth_name' => 'Booth 001',
            ],
            ['booth_status' => '1']
        );

        Booth::firstOrCreate(
            [
                'loksabha_id' => $ls->id,
                'vidhansabha_id' => $vs2->id,
                'block_id' => $b2->id,
                'panchayat_id' => $p2->id,
                'village_id' => $v2->id,
                'booth_name' => 'Booth 002',
            ],
            ['booth_status' => '1']
        );
    }
}


